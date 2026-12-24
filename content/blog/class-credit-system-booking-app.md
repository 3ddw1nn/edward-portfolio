---
title: How to Design a Class Credit System for a Booking App
excerpt: Class packs look like a number on a customer record. A ledger works better. How I modeled credits, bookings and refunds for an art studio's booking app.
tags: Postgres, Prisma, SaaS
---
Bloom Studios is a booking platform I built for an art studio that runs small-group classes. Parents can pay for a single class or buy a pack of credits. One credit books one student into one class, and credits never expire.

![Bloom Studios, a booking platform for an art studio](/images/projects/bloom.webp)

A pack of classes looks like the easy part of an app like this. It touches payments, bookings, cancellations and customer support, so the way you store it matters.

## Don't store a balance

The obvious design is a `credits` column on the customer. Add when they buy, subtract when they book.

It works until a parent writes in to say, "I bought ten and used six, so why do I have three?" The column says 3. It can't say how it got there.

Store every change instead:

```prisma
model CreditTransaction {
  id        String   @id @default(uuid())
  parentId  String
  amount    Int      // +10 for a pack, -1 for a booking
  type      String   // purchase, booking, cancellation, adjustment
  note      String?
  createdAt DateTime @default(now())
}
```

The balance is the sum of the rows:

```ts
async function getBalance(parentId: string) {
  const result = await prisma.creditTransaction.aggregate({
    where: { parentId },
    _sum: { amount: true },
  });
  return result._sum.amount ?? 0;
}
```

This is a ledger, the same idea a bank statement uses. You add rows and leave the old ones alone. If the studio gives someone a free credit, that's a new `adjustment` row with a note, so the history still adds up.

It also gives you a feature for free. The credit activity page in the parent portal is a list of these rows.

You might worry about adding up rows on every request. A family that books twice a week creates about a hundred rows a year, which Postgres can sum easily with an index on `parentId`.

## Save the booking and the charge together

Booking a class does two things: it reserves the spot and it spends the credit. If one succeeds and the other fails, someone gets a free class or pays for nothing. Put both in one transaction:

```ts
await prisma.$transaction([
  prisma.booking.create({
    data: { sessionId, studentId, parentId, status: "confirmed" },
  }),
  prisma.creditTransaction.create({
    data: { parentId, amount: -1, type: "booking", note },
  }),
]);
```

Emails and notifications go after the transaction. A slow email provider shouldn't be able to undo a booking.

## Plan for two people and one spot

A transaction makes the writes succeed or fail together. It doesn't, by itself, stop two parents from both seeing one spot left and both taking it.

If you check capacity first and write second, there's a gap between the two. To close it, lock the class row, then check and write while you hold the lock:

```ts
await prisma.$transaction(async (tx) => {
  await tx.$queryRaw`
    SELECT id FROM class_sessions WHERE id = ${sessionId}::uuid FOR UPDATE
  `;
  // Count the bookings, then create one if there's room.
});
```

The second request waits for the first to finish, then sees the real count. Credit balances need the same care, so that one last credit can't be spent in two browser tabs.

Payment webhooks have their own version of this problem. Stripe can deliver the same event more than once, so record which checkouts you've already credited and let a unique constraint reject the repeat.

## Refund people the way they paid

Cancelling sounds like booking in reverse, but there are two ways to pay for a class:

- **Booked with a credit:** add a `+1` row of type `cancellation`.
- **Paid by card for one class:** refund the card.

So a booking has to remember how it was paid for. In Bloom, a card booking links to its purchase, and a credit booking has no link.

Card refunds can also fail. When that happens, the parent gets a class credit instead, so they never end up with nothing. The cancellation message tells them which one they received.

When the studio cancels a whole class, every family needs a refund. Bloom calls Stripe first, one booking at a time, and then saves all the results in a single database transaction. That way the database never holds a transaction open while it waits on another company's server.

## Handle the class that fills up during checkout

Someone can start paying for the last spot while another parent takes it. By the time the payment goes through, the class is full.

Bloom turns that payment into one class credit. The parent has something they can use right away, and the studio doesn't have to sort it out by hand. The ledger makes this simple, because it's one more row with a note explaining what happened.

## Skip full dates in recurring bookings

Parents can book the next several weeks of a class at once. Some of those dates may be full.

Rejecting the whole request would be frustrating, and charging for full dates would be worse. So each week is handled separately: book it if there's room, skip it if there isn't, and spend a credit only on the dates that worked. The parent then gets a list of which dates were booked and which were full.

## What I'd copy into the next project

- Keep a ledger, and calculate the balance from it.
- Write the booking and the charge in one transaction.
- Lock before you check capacity or balance.
- Record how each booking was paid for, so you can refund it properly.
- Put a readable note on every credit change.

The last one is the smallest, and it's what lets someone at the front desk answer a question without calling a developer.

You can see [Bloom Studios here](https://bloom-studios-psi.vercel.app), or browse [my other apps](/portfolio/applications). If your app also has to deal with recurring times, I wrote about [scheduling across time zones without DST bugs](/blog/schedule-posts-across-time-zones-dst).

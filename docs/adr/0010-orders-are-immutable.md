# An order never changes after it is submitted, so it has no version

The template guards concurrent updates with an aggregate version (optimistic locking). Here an order has a single status, `submitted`, and no use case modifies it, so there is no update to protect. A version column arrives with the first use case that changes an order, such as cancelling it.

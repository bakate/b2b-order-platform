# B2B ordering

Companies order everyday supplies, such as coffee or office goods, for their employees from a fixed catalog.

## Accounts

**Customer**:
A company with an account on the platform. It signs in with one email and password and owns its orders.
_Avoid_: buyer, client, user, account, company

**Company name**:
The name a customer registers under; never blank.

**Session**:
A signed-in period of one customer, which ends at sign-out or after a fixed number of days.
_Avoid_: login, token

## Catalog

**Catalog**:
The list of products customers can order. The platform sets it; customers cannot change it.
_Avoid_: inventory, shop

**Product**:
An item of the catalog with a name, a SKU and a unit price in one currency. Only an active product can be ordered.
_Avoid_: item, article

**SKU**:
The stable reference of a product, unique in the catalog.
_Avoid_: code, reference

**Unit price**:
The price of one unit of a product, in cents of its currency.

## Ordering

**Order**:
A request from one customer for one or more products, priced from the catalog when it is submitted.
_Avoid_: purchase, basket, cart (the cart is the unsent selection in the screen)

**Order line**:
One product of an order with its quantity, keeping the product's name, SKU and unit price as they were when the order was submitted.
_Avoid_: item, row

**Quantity**:
How many units of a product an order line asks for; a whole number above zero.

**Line total**:
The quantity times the unit price of an order line.

**Total**:
The sum of the line totals of an order. All lines of an order share one currency.

**Submitted**:
The only status of an order today: it was accepted and priced. An order never changes after it is submitted.

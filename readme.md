# E-Commerce Backend 

**A scalable and robust e-commerce backend built using Node.js, Express.js, MongoDB, and Redis caching, supporting full-featured product, cart, order, and payment management with Khalti integration.**

---

## Table Of Contents

* [Project Overview](#project-overview)
* [Features](#features)
* [Technologies & Tools](#technologies--tools)
* [Project Structure](#project-structure)
* [Middlewares](#middlewares)
* [Installation](#installation)
* [Environment Variables](#environment-variables)
* [API Documentation](#api-documentation)
* [Caching Strategy](#caching-strategy)
* [Future Improvements](#future-improvements)
* [Author](#author)

---

## Project Overview

It powers an e-commerce platform enabling:

* Browsing, searching, and filtering products
* Adding, updating, and deleting cart items
* Placing orders with stock validation
* Making payments via Khalti and generating receipts
* Admin management for products and orders
* High performance via Redis caching for products and queries

---

## Features

### User Features

* User registration & login
* Cart operations: add/update/delete/clear items
* Order placement with real-time stock checks
* View order history and specific orders
* Generate payment receipts for completed orders

### Admin Features

* Product CRUD operations with SKU and image management
* Order management: update status, filter, paginate, and view user orders
* Payment verification and status tracking

### E-commerce Features

* Real-time stock validation
* Khalti payment gateway integration
* Redis caching for products, product details, and search queries
* Cloudinary integration for image storage

---

## Technologies & Tools

* **Backend:** Node.js, Express.js
* **Database:** MongoDB with Mongoose ODM
* **Caching:** Redis
* **Payment Gateway:** Khalti
* **File Storage:** Cloudinary
* **Validation & Error Handling:** express-validator, custom middleware (ApiError, ApiResponse)
* **Email Generation:** Mailgen
* **Token Generation & Constants:** JWT & constants.js
* **Testing Tools:** Postman

---

## Project Structure

```
Ecommerce-backend/
│
├── app.js                     # Express app initialization
├── index.js                   # Server entry point
├── src/
│   ├── controllers/           # API controllers
│   │   ├── auth.controllers.js
│   │   ├── cart.controllers.js
│   │   ├── order.controllers.js
│   │   ├── payment.controllers.js
│   │   └── product.controllers.js
│   │
│   ├── models/                # Mongoose schemas
│   │   ├── auth.models.js
│   │   ├── cart.models.js
│   │   ├── counter.models.js
│   │   ├── order.models.js
│   │   └── product.models.js
│   │
│   ├── routes/                # Express routers
│   │   ├── auth.routes.js
│   │   ├── cart.routes.js
│   │   ├── order.routes.js
│   │   ├── payment.routes.js
│   │   └── product.routes.js
│   │
│   ├── middlewares/           # Custom middlewares
│   │   ├── auth.middleware.js
│   │   ├── rateLimiter.middleware.js
│   │   ├── validator.middleware.js
│   │   └── multer.middleware.js
│   │
│   ├── utils/                 # Utilities
│   │   ├── asyncHandler.js
│   │   ├── api-error.js
│   │   ├── api-response.js
│   │   ├── cloudinary.js
│   │   ├── redis.js
│   │   ├── image-cache.js
│   │   ├── image-upload.js
│   │   ├── mailgen.js
│   │   ├── tokenGeneration.js
│   │   └── constants.js
│   │
│   ├── validators/            # Request validation schemas
│   │   ├── product.validator.js
│   │   └── user.validator.js
│   │
│   └── db/                    # Database connection setup
│       └── index.js
│
├── .env                        # Environment variables
└── package.json
```

---

## Middlewares

* **Auth Middleware:** Handles JWT-based authentication and role-based authorization.
* **Multer Middleware:** Handles file uploads for product images.
* **RateLimiter Middleware:** Limits repeated requests to APIs to prevent abuse.
* **Validator Middleware:** Validates request payloads using express-validator.

---

## Installation

1. Clone the repository:

```bash
git clone https://github.com/<your-username>/trendywear-backend.git
cd trendywear-backend
```

2. Install dependencies:

```bash
npm install
```

3. Setup environment variables in `.env`:

```
PORT=5000
MONGO_URI=<your-mongodb-uri>
REDIS_URL=<your-redis-url>
KHALTI_BASE_URL=https://khalti.com/api/v2
KHALTI_SECRET_KEY=<your-khalti-secret-key>
CLOUDINARY_CLOUD_NAME=<cloud-name>
CLOUDINARY_API_KEY=<api-key>
CLOUDINARY_API_SECRET=<api-secret>
RETURN_URL=<frontend-return-url>
WEBSITE_URL=<frontend-website-url>
JWT_SECRET=<jwt-secret>
```

4. Start server:

```bash
npm run dev
```

Server runs at `http://localhost:5000`

---

## Sample API Documentation
* **Auth:** Register,login,authentication,authorization
* **Products:** CRUD, search, caching
* **Cart:** Add/update/delete items, clear cart
* **Orders:** Place, view, admin management, pagination, filtering
* **Payments:** Initiate Khalti payment, verify payment, generate receipts


---

## Caching Strategy

* **Redis** caches:

  * `products:all`
  * `product-details:<id>`
  * `search:<query>:page<page>:limit<limit>`

* **Cache Invalidation:** Redis keys are deleted on create/update/delete of products to ensure data consistency.

---

## Future Improvements

* JWT authentication with refresh tokens
* Advanced role-based access control (Admin/Supplier/User)
* Rate limiting on public APIs
* Email notifications for orders and payments
* Multi-currency payment support
* Unit and integration tests
* Implement caching for order queries

---

## Author

**Anup Bashyal**

* Email: [bashyalanup789@gmail.com](mailto:bashyalanup789@gmail.com)

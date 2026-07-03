# Security Specification & Threat Model

This document outlines the security specifications and validation controls designed to secure the cloud-synchronized collections (`custom_destinations` and `custom_reviews`) against malicious manipulation, resource poisoning, or data pollution.

## Data Invariants

1. **Custom Destination ID Integrity**: Handled with `isValidId(destinationId)`. The document ID must strictly match the id attribute declared inside the payload.
2. **Review Integrity**: A review must be bound to a valid state schema, where comments are bounded in size (no Denial of Wallet attacks with giant strings).
3. **Immutability**: Once written, fields like `id`, `createdAt`, or `destinationId` cannot be mutated on updates. Only specific public action triggers or complete schema validations can pass.
4. **No Blanket Reads**: Reads to both collections are unrestricted for viewing, but writes are validated against precise schemas. Let's make everyone who is authenticated or anonymous (depending on system setup) compliant. Since this is an open app where users can register places without forcing a sign-in, we allow open validation, but if we require email verification or authenticated users, let's keep it secure yet flexible.

---

## The "Dirty Dozen" Payloads

Here are 12 specific JSON payloads designed to violate identity, integrity, and temporal laws that our Security Rules will block.

### 1. Destination ID Poisoning (Malicious path ID injection)
* **Goal**: Write a document with an ID containing path-traversal or extremely long values.
* **Payload**: Path `/custom_destinations/../hacker` or `/custom_destinations/verylongid...` (exceeding 128 characters).
* **Expected Result**: `PERMISSION_DENIED`

### 2. Destination Shadow Field Injection (Shadow Key)
* **Goal**: Inject unauthorized variables like `isVerifiedByAdmin` to boost its status.
* **Payload**: `{ "id": "custom-123", "name": "Fake Place", "isVerifiedByAdmin": true, ...}`
* **Expected Result**: `PERMISSION_DENIED`

### 3. Destination Negative Value Poisoning
* **Goal**: Tamper with the `popularity` metric below 0 or above 5.
* **Payload**: `{ "id": "custom-123", "name": "Fake Place", "popularity": -10, ...}`
* **Expected Result**: `PERMISSION_DENIED`

### 4. Destination Giant Text Attack (DoS Wallet)
* **Goal**: Crash the storage quota using a 5MB description string.
* **Payload**: `{ "id": "custom-123", "name": "Fake Place", "description": "A" * 1000000, ...}`
* **Expected Result**: `PERMISSION_DENIED`

### 5. Destination Empty Name Attack
* **Goal**: Write an completely empty place entry to break frontend list rendering.
* **Payload**: `{ "id": "custom-123", "name": "", "city": "Delhi" }`
* **Expected Result**: `PERMISSION_DENIED`

### 6. Destination Missing Main Image
* **Goal**: Bypass required visual representation fields to cause rendering errors.
* **Payload**: `{ "id": "custom-123", "name": "Lal Qila", "city": "Delhi", "state": "Delhi" }`
* **Expected Result**: `PERMISSION_DENIED`

### 7. Review ID Mismatch
* **Goal**: Post a review with a mismatched file key or route.
* **Payload**: `/custom_reviews/rev-abc` with body `{ "id": "rev-xyz", "destinationId": "d1", ... }`
* **Expected Result**: `PERMISSION_DENIED`

### 8. Review Rating Bounds Violation (High)
* **Goal**: Inject an extremely high rating like 120 stars.
* **Payload**: `{ "id": "rev-1", "rating": 120, "comment": "Amazing", ... }`
* **Expected Result**: `PERMISSION_DENIED`

### 9. Review Rating Bounds Violation (Negative)
* **Goal**: Inject negative rating stars.
* **Payload**: `{ "id": "rev-1", "rating": -5, "comment": "Horrible", ... }`
* **Expected Result**: `PERMISSION_DENIED`

### 10. Review Zero Popularity Spam Likes
* **Goal**: Directly set `likes` to an arbitrary huge value.
* **Payload**: `{ "id": "rev-1", "likes": 999999, ... }`
* **Expected Result**: `PERMISSION_DENIED`

### 11. Review Empty UserName Block
* **Goal**: Submit a review with no author name.
* **Payload**: `{ "id": "rev-1", "userName": "", "comment": "Nice." }`
* **Expected Result**: `PERMISSION_DENIED`

### 12. Review Update of Bound Destination ID
* **Goal**: Change the referenced destination of an existing review post-submission.
* **Payload**: Modify `destinationId` from `Taj Mahal` to `Qutub Minar` on updating.
* **Expected Result**: `PERMISSION_DENIED`

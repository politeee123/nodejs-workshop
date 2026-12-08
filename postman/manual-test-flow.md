# ทดสอบด้วยมือตาม Flow

ไล่ตามกล่องใน flow จากบนลงล่าง ทุกขั้นบอกไว้ว่า request ไหน ใส่ body อะไร และควรได้ผลอะไรกลับมา

> **path:** ทุกเส้นขึ้นต้นด้วย `/api/v1/` ตรงกับ flow

## เตรียมตัว

1. เปิด server ด้วย `npm start` (ทุก URL ขึ้นต้นด้วย `http://localhost:3000`)
2. ทุก request ที่มี body ให้ไปที่แท็บ **Body** เลือก **raw** แล้วเลือก **JSON**
3. ขั้นไหนเขียนว่า **Auth: ต้องใช้ token** ให้ไปที่แท็บ **Authorization** เลือก Type เป็น **Bearer Token** แล้ววาง token ที่ได้จากขั้น 5

ข้อมูลที่ใช้: user `shopA` / `pass1111` กับ `shopB` / `pass2222` (ใช้ชื่อคนละชุดกับ Postman collection จะได้ไม่ชนกัน)

---

## ส่วนที่ 1: เข้าสู่ระบบ

### ขั้น 1: เข้าสู่ระบบ (ยังไม่มีข้อมูลในระบบ)
กล่อง **"เข้าสู่ระบบ" → "มีข้อมูลในระบบแล้ว?" → ไม่ใช่**

`POST /api/v1/login` · Auth: ไม่ต้อง
```json
{ "username": "shopA", "password": "pass1111" }
```
**ควรได้:** `400` "ไม่มีข้อมูลในระบบโปรดสมัครสมาชิก" → ไปสมัครสมาชิกต่อ

### ขั้น 2: สมัครสมาชิก
กล่อง **"สมัครสมาชิก"**

`POST /api/v1/register` · Auth: ไม่ต้อง
```json
{ "username": "shopA", "password": "pass1111", "name": "ร้าน A", "age": 25, "phone": "0811111111" }
```
**ควรได้:** `201` "สมัครสมาชิกสำเร็จ" และใน `data` ต้อง **ไม่มี** `password` ให้จด `data._id` ไว้

ลองกรณีผิด:

| ส่ง body | ควรได้ |
|---|---|
| ส่งชุดเดิมซ้ำอีกครั้ง | `400` "username นี้ถูกใช้แล้ว" |
| `{ "username": "shopX" }` (ไม่มี password) | `400` "กรุณากรอก username และ password" |

### ขั้น 3: login อีกครั้ง (ยังไม่ได้ approve)
กล่อง **"มีข้อมูลในระบบแล้ว?" → ใช่ → "ได้รับการ Approve?" → ไม่**

`POST /api/v1/login` · Auth: ไม่ต้อง
```json
{ "username": "shopA", "password": "pass1111" }
```
**ควรได้:** `401` "บัญชีของคุณยังไม่ได้รับการอนุมัติ"

ลองกรณีผิด: `{ "username": "shopA", "password": "ผิด" }` → `400` "username หรือ password ไม่ถูกต้อง"

### ขั้น 4: รอ Approve
กล่อง **"รอ Approve"**

user คนแรกยังไม่มีใครมี token ไป approve ให้ จึงต้องทำเองใน **MongoDB Compass**: เปิด collection `users` หา `shopA` แล้วแก้ `approved` เป็น `true` แล้วกด Update

> ถ้ามี user ที่ approve แล้วอยู่ก่อน (เช่น `shop1` จาก collection) จะใช้ token ของคนนั้นยิงขั้น 18 แทนก็ได้

### ขั้น 5: login สำเร็จ
กล่อง **"ได้รับการ Approve?" → ใช่**

`POST /api/v1/login` · Auth: ไม่ต้อง
```json
{ "username": "shopA", "password": "pass1111" }
```
**ควรได้:** `200` "เข้าสู่ระบบสำเร็จ"
```json
{ "status": 200, "message": "เข้าสู่ระบบสำเร็จ", "data": { "token": "eyJhbGciOi..." } }
```
**copy token นี้ไว้** ทุกขั้นต่อจากนี้ต้องใช้ (token มีอายุ 3 ชั่วโมง)

### ขั้น 6: ลองเรียกโดยไม่มี token
ไม่มีกล่องนี้ใน flow แต่ใช้เช็คว่าต้อง login ก่อนจริง

`GET /api/v1/products` · Authorization: เลือก **No Auth**

**ควรได้:** `401` "ไม่มีสิทธิ์เข้าถึง กรุณา login"
ลองใส่ Bearer Token มั่ว ๆ เช่น `abc` ก็ต้องได้ `401` เหมือนกัน

---

## ส่วนที่ 2: Product

### ขั้น 7: แสดงรายการ Product ทั้งหมด
กล่อง **"แสดงรายการ Product ทั้งหมด"**

`GET /api/v1/products` · Auth: ต้องใช้ token

**ควรได้:** `200` "Success" พร้อม list ของ product
ถ้าใน DB ยังไม่มี product เลย ก็ยังได้ `200` แต่ `data` เป็น `[]`

### ขั้น 8: เพิ่มรายการ Product
กล่อง **"เพิ่มรายการ Product"**

`POST /api/v1/products` · Auth: ต้องใช้ token
```json
{ "name": "เสื้อยืด", "stock": 2 }
```
**ควรได้:** `201` "Success" และ **จด `data._id` ไว้** (ต่อไปเรียกว่า `PRODUCT_ID`)

ลองกรณีผิด: `{ "name": "ติดลบ", "stock": -1 }` → `400` "ข้อมูลไม่ถูกต้อง stock ต้องไม่ติดลบ"
ไม่ใส่ name: `{ "stock": 1 }` → `400` "ข้อมูลไม่ถูกต้อง กรุณากรอกชื่อสินค้า"

### ขั้น 9: แก้ไขรายการ Product
กล่อง **"แก้ไขรายการ Product"**

`PUT /api/v1/products/PRODUCT_ID` · Auth: ต้องใช้ token
```json
{ "name": "เสื้อยืดสีขาว" }
```
**ควรได้:** `200` ชื่อเปลี่ยนเป็น "เสื้อยืดสีขาว" แต่ **`stock` ยังเป็น 2** (ส่งแค่ field ที่อยากแก้ได้)

ลองกรณีผิด:

| ส่ง body | ควรได้ |
|---|---|
| `{ "stock": -5 }` | `400` "ข้อมูลไม่ถูกต้อง stock ต้องไม่ติดลบ" |
| `{ "stock": 2.5 }` | `400` "ข้อมูลไม่ถูกต้อง stock ต้องเป็นจำนวนเต็ม" |
| `{ "stock": "abc" }` | `400` "ข้อมูลไม่ถูกต้อง stock ต้องเป็นตัวเลข" |
| `{ "stock": null }` | `400` "ข้อมูลไม่ถูกต้อง กรุณากรอก stock" |
| `{ "name": "" }` | `400` "ข้อมูลไม่ถูกต้อง กรุณากรอกชื่อสินค้า" |
| `{ "orderid": [] }` | `200` แต่ไม่มีอะไรเปลี่ยน (field นี้ถูกเมิน) |

### ขั้น 10: ลบรายการ Product
กล่อง **"ลบรายการ Product"**

สร้าง product ไว้ลบก่อน: `POST /api/v1/products` body `{ "name": "ของทดลองลบ", "stock": 1 }` แล้วจด `_id` (เรียกว่า `DELETE_ID`)

`DELETE /api/v1/products/DELETE_ID` · Auth: ต้องใช้ token

**ควรได้:** `200` "Success" แล้วลอง `GET /api/v1/products/DELETE_ID` ต้องได้ `400` "ไม่มีproductในร้านค้า" และ `data: null`

### ขั้น 11: ดูรายการ Product 1 รายการ
กล่อง **"ดูรายการ Product 1 รายการ"**

`GET /api/v1/products/PRODUCT_ID` · Auth: ต้องใช้ token

**ควรได้:** `200` ได้ "เสื้อยืดสีขาว" และ `stock: 2`

ลองกรณีผิด: `GET /api/v1/products/000000000000000000000000` หรือ `GET /api/v1/products/abc` → `400` "ไม่มีproductในร้านค้า" และ `data: null`

---

## ส่วนที่ 3: Order

### ขั้น 12: แสดง Order ทั้งหมดของ Product (ยังไม่มี order)
กล่อง **"แสดง Order ทั้งหมดของ Product"**

`GET /api/v1/products/PRODUCT_ID/orders` · Auth: ต้องใช้ token

**ควรได้:** `200` "Success" และ `data` เป็น `[]`

### ขั้น 13: เพิ่ม Order ใน Product (stock พอ)
กล่อง **"เพิ่ม Order ใน Product" → "Order ไม่มากกว่าใน Stock?" → ใช่ → "บันทึก Order"**

`POST /api/v1/products/PRODUCT_ID/orders` · Auth: ต้องใช้ token · ไม่ต้องใส่ body

**ควรได้:** `201` "Success" และ `data` มี `productid` กับ `productname` เป็น "เสื้อยืดสีขาว"

**ยิงซ้ำอีก 1 ครั้ง** ก็ต้องได้ `201` เหมือนกัน (stock 2 → 1 → 0)

### ขั้น 14: เพิ่ม Order เกิน Stock
กล่อง **"Order ไม่มากกว่าใน Stock?" → ไม่ → "ไม่สามารถเพิ่ม Order ได้"**

`POST /api/v1/products/PRODUCT_ID/orders` ยิงเป็นครั้งที่ 3

**ควรได้:** `400` "สินค้าหมด stock"

ลองกรณีผิด: `POST /api/v1/products/000000000000000000000000/orders` → `400` "ไม่มีใน product ในร้านค้า" และ `data: null`

### ขั้น 15: เช็คว่า stock ลดลงจริง
`GET /api/v1/products/PRODUCT_ID` → `200` และ `stock` ต้องเป็น **0**

### ขั้น 16: แสดง Order ทั้งหมดของ Product (มี order แล้ว)
`GET /api/v1/products/PRODUCT_ID/orders` → `200` ได้ order **2 ใบ** แต่ละใบมี `_id`, `productid`, `productname`, `createdAt`

### ขั้น 17: แสดง Order ทุกรายการ
กล่อง **"แสดง Order ทุกรายการ"**

`GET /api/v1/orders` · Auth: ต้องใช้ token

**ควรได้:** `200` "Success" พร้อม order ทุกใบในระบบ (รวมของ product อื่นด้วย)

### ขั้น 17.1: ลบ Product ที่มี Order (กันข้อมูลค้าง)
`DELETE /api/v1/products/PRODUCT_ID` → `400` "ลบไม่ได้ เพราะ product นี้มี order อยู่"

---

## ส่วนที่ 4: Approve user คนอื่นผ่าน API

### ขั้น 18: สมัคร shopB แล้ว approve ด้วย token ของ shopA
1. `POST /api/v1/register` (Auth: ไม่ต้อง)
   ```json
   { "username": "shopB", "password": "pass2222", "name": "ร้าน B" }
   ```
   → `201` จด `data._id` ไว้ (เรียกว่า `USER_B_ID`)
2. `PUT /api/v1/users/USER_B_ID/approve` แบบ **No Auth** → `401` "ไม่มีสิทธิ์เข้าถึง กรุณา login"
   - ลองกรณีผิด: `PUT /api/v1/users/000000000000000000000000/approve` ใส่ token → `400` "ไม่พบผู้ใช้" และ `data: null`
3. `PUT /api/v1/users/USER_B_ID/approve` ใส่ token ของ shopA → `200` "อนุมัติผู้ใช้สำเร็จ" และ `approved: true`
4. `POST /api/v1/login` ด้วย `{ "username": "shopB", "password": "pass2222" }` → `200` ได้ token ของ shopB

### ขั้น 19: ดู users ทั้งหมด
`GET /api/v1/users` · Auth: ต้องใช้ token → `200` เห็น shopA กับ shopB และ **ไม่มี `password` ของใครหลุดออกมา**

---

## สรุป status code ที่ควรเห็น

| สถานการณ์ | status |
|---|---|
| สำเร็จ (รวมถึง list ว่างที่ได้ `data: []`) | `200` |
| สร้างสำเร็จ (สมัครสมาชิก, เพิ่ม product, เพิ่ม order) | `201` |
| ข้อมูลไม่ครบ / ไม่ถูกต้อง / หาไม่เจอ (`data: null`) / ของหมด / ลบไม่ได้ | `400` |
| ยังไม่ approve / ไม่มี token / token ผิดหรือหมดอายุ | `401` |
| server พัง | `500` |

## ล้างข้อมูลหลังทดสอบ

product "เสื้อยืดสีขาว" ลบผ่าน API ไม่ได้เพราะมี order ถ้าจะล้าง ให้ลบใน MongoDB Compass:
1. collection `orders`: ลบ order ที่ `productname` เป็น "เสื้อยืดสีขาว"
2. collection `products`: ลบ "เสื้อยืดสีขาว"
3. collection `users`: ลบ `shopA` กับ `shopB`

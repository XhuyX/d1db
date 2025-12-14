# WORKFLOW TỔNG QUAN VÀ CÂU HỎI CHẤM ĐIỂM

## PHẦN 1: WORKFLOW TỔNG QUAN CỦA DỰ ÁN

### 1.1. Kiến trúc tổng thể (Architecture Overview)

```
┌─────────────────────────────────────────────────────────────┐
│                      CLIENT (Browser)                         │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐    │
│  │   HTML   │  │   CSS    │  │    JS    │  │  Images  │    │
│  │   (EJS)  │  │ (Bootstrap)│ │ (Client) │  │(Cloudinary)│  │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘    │
└─────────────────────────────────────────────────────────────┘
                            ↕ HTTP/HTTPS
┌─────────────────────────────────────────────────────────────┐
│                    SERVER (Node.js/Express)                 │
│  ┌──────────────────────────────────────────────────────┐   │
│  │              MIDDLEWARE LAYER                        │   │
│  │  ┌──────────────┐  ┌──────────────┐                │   │
│  │  │   Session    │  │   Auth        │                │   │
│  │  │   Manager    │  │   Middleware │                │   │
│  │  └──────────────┘  └──────────────┘                │   │
│  └──────────────────────────────────────────────────────┘   │
│  ┌──────────────────────────────────────────────────────┐   │
│  │                  ROUTES LAYER                        │   │
│  │  /login  /register  /characters  /deck  /admin      │   │
│  └──────────────────────────────────────────────────────┘   │
│  ┌──────────────────────────────────────────────────────┐   │
│  │                SERVICES LAYER                        │   │
│  │  AuthenticationService  │  UserService               │   │
│  │  StatsCalculationService│  DeckAnalysisService      │   │
│  │  UnitController         │  ViewDataBuilder           │   │
│  └──────────────────────────────────────────────────────┘   │
│  ┌──────────────────────────────────────────────────────┐   │
│  │              REPOSITORIES LAYER                       │   │
│  │  MongoUnitRepository  │  MongoEquipmentRepository    │   │
│  │  MongoUserRepository  │  (Data Access Layer)         │   │
│  └──────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
                            ↕ Mongoose ODM
┌─────────────────────────────────────────────────────────────┐
│                    DATABASE (MongoDB)                        │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐                │
│  │  units   │  │equipments │  │  users   │                │
│  │ collection│ │collection │ │collection│                │
│  └──────────┘  └──────────┘  └──────────┘                │
└─────────────────────────────────────────────────────────────┘
                            ↕ API
┌─────────────────────────────────────────────────────────────┐
│              EXTERNAL SERVICES                               │
│  ┌──────────┐                                               │
│  │Cloudinary│  (Image Hosting)                               │
│  └──────────┘                                               │
└─────────────────────────────┘
```

### 1.2. Luồng xử lý request tổng quan

```
1. CLIENT REQUEST
   ↓
2. EXPRESS MIDDLEWARE
   ├─ Body Parser (parse request body)
   ├─ Session Manager (check session)
   ├─ Auth Middleware (check authentication nếu cần)
   └─ Static Files (serve CSS, JS, images)
   ↓
3. ROUTE HANDLER
   ├─ Parse request parameters
   ├─ Validate input (nếu cần)
   └─ Call Service Layer
   ↓
4. SERVICE LAYER
   ├─ Business Logic
   ├─ Call Repository Layer
   └─ Process Data
   ↓
5. REPOSITORY LAYER
   ├─ Build MongoDB Query
   ├─ Execute Query
   └─ Return Data
   ↓
6. SERVICE LAYER (tiếp)
   ├─ Process Results
   └─ Return to Route
   ↓
7. ROUTE HANDLER (tiếp)
   ├─ Build View Data
   └─ Render View
   ↓
8. RESPONSE
   └─ Send HTML to Client
```

### 1.3. Workflow các chức năng chính

#### A. Workflow Đăng ký/Đăng nhập

```
┌─────────────────────────────────────────────────────────────┐
│                    ĐĂNG KÝ (REGISTER)                       │
└─────────────────────────────────────────────────────────────┘

1. User truy cập /register
   ↓
2. Route: GET /register
   ├─ Check session (nếu đã login → redirect)
   └─ Render register.ejs
   ↓
3. User điền form và submit
   ↓
4. Route: POST /register
   ├─ Parse: username, password, confirmPassword
   ├─ Validate: check empty, password match
   └─ Call AuthenticationService.register()
   ↓
5. AuthenticationService.register()
   ├─ Check username exists (MongoUserRepository.findByUsername)
   ├─ Validate password strength
   ├─ Hash password (PasswordUtils.hashPassword với bcrypt)
   └─ Create user (MongoUserRepository.create)
   ↓
6. Nếu thành công:
   ├─ Set session (req.session.loggedUser)
   └─ Redirect to /characters
   ↓
7. Nếu thất bại:
   └─ Render register.ejs với error message

┌─────────────────────────────────────────────────────────────┐
│                    ĐĂNG NHẬP (LOGIN)                        │
└─────────────────────────────────────────────────────────────┘

1. User truy cập /login
   ↓
2. Route: GET /login
   └─ Render login.ejs
   ↓
3. User điền form và submit
   ↓
4. Route: POST /login
   ├─ Parse: username, password
   └─ Call AuthenticationService.authenticate()
   ↓
5. AuthenticationService.authenticate()
   ├─ Check Admin (AdminManager.verifyPassword)
   │   └─ Nếu là admin → return admin user object
   ├─ Check Regular User (MongoUserRepository.findByUsername)
   │   ├─ Verify password (PasswordUtils.comparePassword với bcrypt)
   │   └─ Return user object nếu match
   └─ Return null nếu không match
   ↓
6. Nếu authenticated:
   ├─ Set session (req.session.loggedUser)
   └─ Redirect to /characters
   ↓
7. Nếu không authenticated:
   └─ Render login.ejs với error message
```

#### B. Workflow Xem danh sách nhân vật

```
┌─────────────────────────────────────────────────────────────┐
│              XEM DANH SÁCH NHÂN VẬT                        │
└─────────────────────────────────────────────────────────────┘

1. User truy cập /characters?rarity=SSR&attribute=Fire&page=1
   ↓
2. Route: GET /characters
   ├─ Parse query params (rarity, attribute, page, search)
   └─ Call UnitController.getAllUnits()
   ↓
3. UnitController.getAllUnits()
   ├─ Parse filter params (UnitFilterService.parseFilterParams)
   ├─ Parse page (PaginationService.parsePage)
   └─ Call MongoUnitRepository.loadAll() hoặc executeQuery()
   ↓
4. MongoUnitRepository
   ├─ Check cache (CacheManager)
   ├─ Build MongoDB query (QueryBuilder.buildQuery)
   │   ├─ Filter by rarity (isSsr: true/false)
   │   ├─ Filter by attribute
   │   └─ Filter by search (name regex)
   ├─ Build sort (QueryBuilder.buildSort)
   ├─ Execute query với pagination
   │   ├─ skip = (page - 1) * itemsPerPage
   │   └─ limit = itemsPerPage (15)
   └─ Return: { units, total, page, totalPages }
   ↓
5. UnitController (tiếp)
   └─ Return result
   ↓
6. Route (tiếp)
   ├─ Build view data (ViewDataBuilder.buildUnitsListViewData)
   │   ├─ Add pagination info
   │   ├─ Add filter values
   │   └─ Add current filters
   └─ Render unitList.ejs
   ↓
7. EJS Template renders HTML
   └─ Send to client
```

#### C. Workflow Deck Builder

```
┌─────────────────────────────────────────────────────────────┐
│                    DECK BUILDER                             │
└─────────────────────────────────────────────────────────────┘

1. User (đã login) truy cập /deck
   ↓
2. AuthMiddleware.requireAuth()
   ├─ Check session.loggedUser
   └─ Nếu chưa login → redirect to /login
   ↓
3. Route: GET /deck
   ├─ Get logged user (SessionManager.getLoggedUser)
   └─ Load data in parallel:
       ├─ All units (MongoUnitRepository.loadAll)
       ├─ All equipment (MongoEquipmentRepository.loadAll)
       └─ User deck (UserService.getDeck)
   ↓
4. Process deck data:
   ├─ Filter owned units
   ├─ Map unit names to unit objects
   ├─ Get main units và support units
   └─ Get equipment arrays
   ↓
5. Calculate stats cho từng slot:
   ├─ For each main unit:
   │   ├─ Get equipment list
   │   ├─ Get support unit (nếu có)
   │   └─ Call StatsCalculationService.calculateFinalStats()
   │       ├─ Base stats từ main unit
   │       ├─ +50% từ support unit
   │       ├─ +Equipment stats (same type x1.2)
   │       └─ +% bonus từ equipment abilities
   └─ For each support unit:
       ├─ Get equipment list
       └─ Calculate stats (không có support multiplier)
   ↓
6. Analyze buffs/debuffs:
   └─ Call DeckAnalysisService.analyzeBuffsAndDebuffs()
       ├─ Parse abilities từ units (abi1, abi2, spAbi, awkn1-3)
       ├─ Parse abilities từ equipment
       ├─ Classify: Individual vs Party-wide
       ├─ Classify: Buff vs Debuff
       └─ Return: { individualBuffs, individualDebuffs, partyBuffs, partyDebuffs }
   ↓
7. Build view data:
   ├─ Deck structure
   ├─ Units và equipment
   ├─ Calculated stats
   └─ Buff/debuff analysis
   ↓
8. Render deck.ejs
   └─ Display deck builder interface

┌─────────────────────────────────────────────────────────────┐
│                    LƯU ĐỘI HÌNH                             │
└─────────────────────────────────────────────────────────────┘

1. User thay đổi deck và click "Lưu"
   ↓
2. Route: POST /deck/save
   ├─ Parse deck data từ request body
   │   ├─ mainUnits: [5 unit names]
   │   ├─ supportUnits: [5 unit names]
   │   ├─ mainEquipment: [[4 equipment names] x 5]
   │   └─ supportEquipment: [[4 equipment names] x 5]
   └─ Call UserService.saveDeck()
   ↓
3. UserService.saveDeck()
   ├─ Get user (MongoUserRepository.findByUsername)
   ├─ Update deck field
   └─ Save user (MongoUserRepository.update)
   ↓
4. Return success
   └─ Redirect to /deck
```

#### D. Workflow Thêm/Xóa nhân vật vào bộ sưu tập

```
┌─────────────────────────────────────────────────────────────┐
│          THÊM/XÓA NHÂN VẬT VÀO BỘ SƯU TẬP                  │
└─────────────────────────────────────────────────────────────┘

1. User click "Thêm" hoặc "Xóa" trên unit card
   ↓
2. Route: POST /my-units/add hoặc /my-units/remove
   ├─ Parse: unitName từ request body
   ├─ Get logged user (SessionManager.getLoggedUser)
   └─ Call UserService.addUnit() hoặc removeUnit()
   ↓
3. UserService.addUnit() / removeUnit()
   ├─ Get user (MongoUserRepository.findByUsername)
   ├─ Update ownedUnitNames array
   │   ├─ Add: push unitName (nếu chưa có)
   │   └─ Remove: filter out unitName
   └─ Save user (MongoUserRepository.update)
   ↓
4. Return success
   └─ Redirect to /my-units hoặc /characters
```

---

## PHẦN 2: WORKFLOW TỪNG FILE

### 2.1. Entry Point: server.js

```javascript
// WORKFLOW:
1. Require AppConfig và CONSTANTS
2. Create Express app (AppConfig.createApp)
   ├─ Setup view engine (EJS)
   ├─ Setup middleware (body parser, session)
   ├─ Setup static files
   └─ Setup view helpers
3. Setup routes (AppConfig.setupRoutes)
   ├─ Register all route modules
   └─ Setup home redirect
4. Connect MongoDB (connectMongoDB)
5. Start server (app.listen)
```

### 2.2. Config: config/app.js

```javascript
// WORKFLOW AppConfig.createApp():
1. Create Express instance
2. Configure view engine (EJS)
3. Setup body parser middleware
4. Setup session middleware
5. Setup static file serving
6. Setup view helpers (getUnitImageUrl, getEquipmentImageUrl)
7. Return configured app

// WORKFLOW AppConfig.setupRoutes():
1. Import all route modules
2. Register routes với app.use()
3. Setup home redirect route
```

### 2.3. Routes: routes/login.js

```javascript
// WORKFLOW GET /login:
1. Render login.ejs với errorMessage = null

// WORKFLOW POST /login:
1. Parse username, password từ req.body
2. Call AuthenticationService.authenticate()
3. Nếu authenticated:
   ├─ Set req.session.loggedUser
   └─ Redirect to /characters
4. Nếu không authenticated:
   └─ Render login.ejs với error message
```

### 2.4. Routes: routes/register.js

```javascript
// WORKFLOW GET /register:
1. Check nếu đã login → redirect
2. Render register.ejs

// WORKFLOW POST /register:
1. Parse username, password, confirmPassword
2. Validate:
   ├─ Check empty fields
   └─ Check password match
3. Call AuthenticationService.register()
4. Nếu thành công:
   ├─ Set session
   └─ Render success message với redirect
5. Nếu thất bại:
   └─ Render error message
```

### 2.5. Routes: routes/units.js

```javascript
// WORKFLOW GET /characters:
1. Parse filter params (UnitController.filterService.parseFilterParams)
2. Parse page (UnitController.paginationService.parsePage)
3. Call UnitController.getAllUnits()
4. Build view data (ViewDataBuilder.buildUnitsListViewData)
5. Render unitList.ejs
```

### 2.6. Routes: routes/deck.js

```javascript
// WORKFLOW GET /deck:
1. AuthMiddleware.requireAuth() check
2. Get logged user
3. Load data in parallel:
   ├─ All units
   ├─ All equipment
   └─ User deck
4. Process deck:
   ├─ Filter owned units
   ├─ Map names to objects
   └─ Get equipment arrays
5. Calculate stats (StatsCalculationService)
6. Analyze buffs/debuffs (DeckAnalysisService)
7. Build view data
8. Render deck.ejs

// WORKFLOW POST /deck/save:
1. Parse deck data
2. Call UserService.saveDeck()
3. Redirect to /deck
```

### 2.7. Services: services/AuthenticationService.js

```javascript
// WORKFLOW authenticate():
1. Check admin (AdminManager.verifyPassword)
   └─ Nếu là admin → return admin user
2. Find user (MongoUserRepository.findByUsername)
3. Verify password:
   ├─ Nếu password đã hash → PasswordUtils.comparePassword
   └─ Nếu password chưa hash → hash và update (backward compatibility)
4. Return user object hoặc null

// WORKFLOW register():
1. Check username exists (MongoUserRepository.findByUsername)
2. Validate password strength
3. Hash password (PasswordUtils.hashPassword)
4. Create user (MongoUserRepository.create)
5. Return { success, user } hoặc { success: false, message }
```

### 2.8. Services: services/StatsCalculationService.js

```javascript
// WORKFLOW calculateFinalStats():
1. Load all equipment
2. Filter và map equipment names to objects
3. Calculate base stats:
   ├─ From main unit (maxHp, maxAtk, maxDef)
   └─ +50% from support unit (nếu có)
4. Calculate equipment stats:
   ├─ For each equipment:
   │   ├─ Check same type (attribute match)
   │   ├─ Base stats (hp, atk, def)
   │   └─ Apply same type multiplier (x1.2) nếu cùng thuộc tính
   └─ Sum all equipment stats
5. Parse % bonuses từ equipment abilities:
   ├─ Parse ability text với AbilityParser
   └─ Extract % values (HP%, ATK%, DEF%)
6. Apply % bonuses:
   ├─ Calculate % bonus cho unit stats
   ├─ Calculate % bonus cho từng equipment
   └─ Sum all
7. Round down each part
8. Sum all parts (unit + equipment + bonuses)
9. Return { finalHp, finalAtk, finalDef }
```

### 2.9. Services: services/DeckAnalysisService.js

```javascript
// WORKFLOW analyzeBuffsAndDebuffs():
1. Initialize arrays:
   ├─ individualBuffs, individualDebuffs
   ├─ partyBuffs, partyDebuffs
2. Process main units:
   ├─ For each unit:
   │   ├─ Collect all abilities (abi1, abi2, spAbi, awkn1-3)
   │   ├─ Parse abilities với AbilityParser
   │   ├─ Classify buff/debuff
   │   └─ Classify individual/party-wide
   └─ Add to appropriate arrays
3. Process equipment:
   ├─ For each equipment in deck:
   │   ├─ Get ability (same type hoặc not same type)
   │   ├─ Parse với AbilityParser
   │   └─ Classify và add to arrays
4. Return { individualBuffs, individualDebuffs, partyBuffs, partyDebuffs }
```

### 2.10. Repositories: repositories/MongoUnitRepository.js

```javascript
// WORKFLOW loadAll():
1. Check cache (CacheManager.get)
2. Nếu có cache → return cached data
3. Nếu không có cache:
   ├─ Query MongoDB (Unit.find().lean())
   ├─ Store in cache
   └─ Return data

// WORKFLOW executeQuery():
1. Build query (QueryBuilder.buildQuery)
2. Build sort (QueryBuilder.buildSort)
3. Execute với pagination:
   ├─ Count total (for pagination)
   ├─ Skip và limit
   └─ Return results
4. Return { units, total, page, totalPages }
```

### 2.11. Repositories: repositories/MongoUserRepository.js

```javascript
// WORKFLOW findByUsername():
1. Query MongoDB (User.findOne({ username }))
2. Return user object hoặc null

// WORKFLOW create():
1. Check username exists
2. Create new user document
3. Save to MongoDB (User.create())
4. Return user object

// WORKFLOW update():
1. Find user (User.findOne({ username }))
2. Update fields
3. Save (User.save())
4. Return updated user
```

---

## PHẦN 3: CÂU HỎI CHẤM ĐIỂM VÀ CÂU TRẢ LỜI MONG ĐỢI

### Nhóm 1: Kiến trúc và Thiết kế

**Câu hỏi 1:** Bạn đã áp dụng những design pattern nào trong dự án này?

**Câu trả lời mong đợi:**
- **MVC Pattern:** Tách biệt Routes (Controller), Services (Business Logic), Repositories (Data Access), Views (Presentation)
- **Repository Pattern:** Tách biệt data access logic khỏi business logic, dễ dàng thay đổi database
- **Service Layer Pattern:** Tách business logic khỏi routes, dễ test và maintain
- **Dependency Injection:** Services nhận dependencies qua constructor
- **Single Responsibility Principle:** Mỗi class/file chỉ có một trách nhiệm
- **Separation of Concerns:** Tách biệt các concerns (authentication, data access, business logic)

**Câu hỏi 2:** Tại sao bạn chọn kiến trúc này? Có thể cải thiện như thế nào?

**Câu trả lời mong đợi:**
- **Lý do chọn:**
  - Dễ maintain và mở rộng
  - Dễ test từng layer riêng biệt
  - Code dễ đọc và hiểu
  - Tuân thủ SOLID principles
- **Có thể cải thiện:**
  - Thêm DTO (Data Transfer Objects) để tách biệt data structure
  - Thêm Validation layer riêng
  - Thêm Error handling middleware tập trung
  - Thêm Logging service tập trung
  - Có thể thêm API layer để hỗ trợ mobile app sau này

**Câu hỏi 3:** Bạn đã xử lý lỗi như thế nào trong dự án?

**Câu trả lời mong đợi:**
- **Try-catch blocks:** Trong các async functions
- **BaseRouteHandler.asyncHandler:** Wrapper để catch errors tự động trong routes
- **Error messages:** Sử dụng CONSTANTS.MESSAGES.ERROR để tập trung error messages
- **User-friendly errors:** Hiển thị lỗi dễ hiểu cho user
- **Console logging:** Log errors để debug
- **Có thể cải thiện:** Thêm error logging service (Winston), error tracking (Sentry)

---

### Nhóm 2: Database và Data Access

**Câu hỏi 4:** Tại sao bạn chọn MongoDB thay vì SQL database?

**Câu trả lời mong đợi:**
- **Lý do:**
  - Schema linh hoạt: Units và Equipments có nhiều fields optional
  - Dễ mở rộng: Có thể thêm fields mới mà không cần migration
  - Phù hợp với Node.js ecosystem
  - Nested documents: Deck structure phù hợp với nested schema
- **Trade-offs:**
  - Không có joins (phải query nhiều lần hoặc denormalize)
  - Không có transactions (nhưng không cần trong use case này)
  - Có thể dùng SQL nếu cần relationships phức tạp hơn

**Câu hỏi 5:** Bạn đã tối ưu database như thế nào?

**Câu trả lời mong đợi:**
- **Indexes:** 
  - Index trên `name` (unique, thường query)
  - Index trên `isSsr`, `attribute` (filter thường dùng)
  - Index trên `username` (user lookup)
- **Lean queries:** Sử dụng `.lean()` để giảm overhead của Mongoose
- **Caching:** Cache kết quả query với CacheManager
- **Pagination:** Chỉ load data cần thiết cho mỗi page
- **Query optimization:** Sử dụng QueryBuilder để build queries hiệu quả

**Câu hỏi 6:** Bạn đã xử lý relationships giữa các collections như thế nào?

**Câu trả lời mong đợi:**
- **Users ↔ Units:** Many-to-Many qua `ownedUnitNames` array (denormalized)
- **Users ↔ Equipments:** Indirect qua deck structure
- **Units ↔ Equipments:** Indirect qua deck structure
- **Lý do denormalize:**
  - Đơn giản hóa queries
  - Tăng performance (không cần joins)
  - Phù hợp với MongoDB
- **Trade-off:** Phải maintain consistency khi update unit names

---

### Nhóm 3: Security và Authentication

**Câu h�ỏi 7:** Bạn đã bảo mật ứng dụng như thế nào?

**Câu trả lời mong đợi:**
- **Password hashing:** Sử dụng bcrypt với salt rounds
- **Session management:** Express-session với secure cookies
- **Input validation:** Validate username, password trong registration
- **SQL Injection:** Không áp dụng (MongoDB + Mongoose tự động escape)
- **XSS:** EJS tự động escape, nhưng cần cẩn thận với user input
- **CSRF:** Có thể thêm CSRF tokens cho forms
- **Rate limiting:** Có thể thêm express-rate-limit
- **Environment variables:** API keys trong .env, không commit

**Câu hỏi 8:** Tại sao bạn hash password với bcrypt? Có phương án nào khác không?

**Câu trả lời mong đợi:**
- **Lý do bcrypt:**
  - Adaptive hashing: Tự động tăng độ khó theo thời gian
  - Salt tự động: Mỗi password có salt riêng
  - Slow by design: Chống brute force
  - Industry standard: Được sử dụng rộng rãi
- **Phương án khác:**
  - **Argon2:** Mới hơn, an toàn hơn, nhưng phức tạp hơn
  - **scrypt:** Tương tự bcrypt
  - **PBKDF2:** Cũ hơn, ít được dùng
- **Chọn bcrypt:** Cân bằng giữa security và simplicity

**Câu hỏi 9:** Bạn đã xử lý admin accounts như thế nào?

**Câu trả lời mong đợi:**
- **Tách biệt:** Admin accounts lưu trong `data/admin.json`, không trong MongoDB users collection
- **Lý do:**
  - Tách biệt quyền admin khỏi user thường
  - Dễ quản lý và backup
  - Không cần migrate khi thay đổi user schema
- **AdminManager:** Class riêng để quản lý admin accounts
- **Password hashing:** Admin passwords cũng được hash với bcrypt
- **Có thể cải thiện:** Thêm role-based access control (RBAC)

---

### Nhóm 4: Performance và Optimization

**Câu hỏi 10:** Bạn đã tối ưu performance như thế nào?

**Câu trả lời mong đợi:**
- **Caching:**
  - Cache kết quả query units/equipments
  - Cache filter values
  - TTL: 5 phút
- **Database:**
  - Indexes trên các fields thường query
  - Lean queries để giảm overhead
  - Pagination để giảm data transfer
- **Parallel queries:** Sử dụng Promise.all() để query song song
- **Image optimization:** Cloudinary tự động optimize images
- **Client-side:**
  - Lazy loading images (có thể thêm)
  - Pagination để giảm DOM size
- **Có thể cải thiện:**
  - Redis cho caching
  - CDN cho static assets
  - Database connection pooling

**Câu hỏi 11:** Bạn đã xử lý tính toán chỉ số như thế nào? Có thể tối ưu không?

**Câu trả lời mong đợi:**
- **Công thức phức tạp:**
  1. Base stats từ unit + 50% từ support
  2. Equipment stats (same type x1.2)
  3. Parse % bonuses từ abilities
  4. Apply % bonuses
  5. Round down và sum
- **Tối ưu:**
  - Cache kết quả tính toán (nếu unit/equipment không đổi)
  - Parallel calculation cho nhiều slots
  - Pre-calculate equipment stats
- **Có thể cải thiện:**
  - Web Workers cho tính toán nặng
  - Index equipment abilities để parse nhanh hơn
  - Memoization cho các tính toán lặp lại

---

### Nhóm 5: Code Quality và Best Practices

**Câu hỏi 12:** Bạn đã tuân thủ những coding standards nào?

**Câu trả lời mong đợi:**
- **Naming conventions:**
  - camelCase cho variables/functions
  - PascalCase cho classes
  - UPPER_CASE cho constants
- **File organization:**
  - Mỗi file một class/function chính
  - Tách biệt concerns
- **Comments:**
  - JSDoc comments cho functions
  - Inline comments cho logic phức tạp
- **Error handling:**
  - Try-catch blocks
  - Meaningful error messages
- **Code structure:**
  - Single Responsibility Principle
  - DRY (Don't Repeat Yourself)
  - Separation of Concerns

**Câu hỏi 13:** Bạn đã test code như thế nào?

**Câu trả lời mong đợi:**
- **Manual testing:** Test các chức năng chính
- **Integration testing:** Test flow hoàn chỉnh
- **Có thể cải thiện:**
  - Unit tests với Jest/Mocha
  - Integration tests với Supertest
  - E2E tests với Puppeteer/Cypress
  - Test coverage reports

**Câu hỏi 14:** Bạn đã xử lý dependencies như thế nào?

**Câu trả lời mong đợi:**
- **package.json:** Quản lý dependencies
- **package-lock.json:** Lock versions để đảm bảo consistency
- **.env:** Environment variables cho config
- **Version pinning:** Sử dụng specific versions hoặc ranges
- **Security:** Có thể dùng `npm audit` để check vulnerabilities
- **Có thể cải thiện:**
  - Dependabot để auto-update
  - Snyk để scan vulnerabilities

---

### Nhóm 6: Deployment và DevOps

**Câu hỏi 15:** Bạn đã chuẩn bị deployment như thế nào?

**Câu trả lời mong đợi:**
- **.gitignore:** Ignore files không cần thiết (node_modules, .env, data files)
- **Environment variables:** Tách config ra .env
- **Cloudinary:** Ảnh trên Cloudinary, không cần upload local assets
- **MongoDB:** Data trên MongoDB, không cần JSON files
- **Documentation:** README.md, DEPLOYMENT.md với hướng dẫn chi tiết
- **Scripts:** npm scripts cho các tasks (start, migrate, upload)
- **Có thể cải thiện:**
  - Docker containerization
  - CI/CD pipeline
  - Environment-specific configs
  - Health checks

**Câu hỏi 16:** Bạn đã xử lý migration data như thế nào?

**Câu trả lời mong đợi:**
- **Scripts:** 
  - `migrate-to-mongodb.js`: Migrate từ JSON sang MongoDB
  - `import-data-to-mongodb.js`: Import data vào MongoDB
- **Cloudinary upload:**
  - `upload-to-cloudinary.js`: Upload unit images
  - `upload-equipment-to-cloudinary.js`: Upload equipment images
- **Process:**
  1. Scrape data (local)
  2. Upload images to Cloudinary
  3. Migrate data to MongoDB
  4. Deploy application
- **Có thể cải thiện:**
  - Database migration tools (Mongoose migrations)
  - Rollback mechanism
  - Data validation before migration

---

### Nhóm 7: Tính năng và Logic nghiệp vụ

**Câu hỏi 17:** Công thức tính toán chỉ số của bạn như thế nào? Tại sao lại như vậy?

**Câu trả lời mong đợi:**
- **Công thức:**
  1. Base stats = Unit stats + 50% Support unit stats
  2. Equipment stats = Sum(equipment base stats × same type multiplier)
  3. % Bonuses = Parse từ equipment abilities
  4. Final stats = Round down(Base + Equipment) × (1 + % bonuses)
- **Lý do:**
  - Support unit chỉ cung cấp 50% stats (game mechanic)
  - Same type equipment có bonus 1.2x (game mechanic)
  - % bonuses được apply sau khi sum (game mechanic)
  - Round down để match với game
- **Validation:** Đã test với nhiều combinations để đảm bảo đúng

**Câu hỏi 18:** Bạn đã parse buff/debuff như thế nào?

**Câu trả lời mong đợi:**
- **AbilityParser:** Utility class để parse ability text
- **Pattern matching:** Sử dụng regex để tìm patterns
- **Classification:**
  - Buff vs Debuff: Tìm keywords (tăng/giảm)
  - Individual vs Party-wide: Tìm keywords (toàn đội/cá nhân)
- **Challenges:**
  - Text là tiếng Nhật, cần translate hoặc pattern matching
  - Nhiều format khác nhau
- **Có thể cải thiện:**
  - NLP để parse tốt hơn
  - Database của abilities để lookup
  - Machine learning để classify

**Câu hỏi 19:** Bạn đã xử lý image URLs như thế nào?

**Câu trả lời mong đợi:**
- **Dual support:** Hỗ trợ cả Cloudinary URL và local path
- **Helper functions:** `getUnitImageUrl()`, `getEquipmentImageUrl()` trong app.js
- **Logic:**
  - Nếu URL bắt đầu với http/https → Cloudinary URL
  - Nếu không → Local path
- **Lý do:**
  - Backward compatibility với local development
  - Smooth migration từ local sang Cloudinary
- **Có thể cải thiện:**
  - Image optimization với Cloudinary transformations
  - Lazy loading
  - Responsive images

---

### Nhóm 8: Mở rộng và Cải thiện

**Câu hỏi 20:** Nếu phát triển tiếp, bạn sẽ làm gì?

**Câu trả lời mong đợi:**
- **Short-term:**
  - Unit tests và integration tests
  - Error logging service
  - API RESTful cho mobile app
  - Export/Import deck
- **Medium-term:**
  - Chia sẻ deck với cộng đồng
  - So sánh decks
  - Lịch sử thay đổi deck
  - Thống kê và analytics
- **Long-term:**
  - Real-time collaboration
  - AI recommendations cho deck
  - Social features (comments, likes)
  - Mobile app (React Native)

**Câu hỏi 21:** Những thách thức lớn nhất bạn gặp phải là gì?

**Câu trả lời mong đợi:**
- **Tính toán chỉ số:** Công thức phức tạp, nhiều edge cases
- **Parse buff/debuff:** Text là tiếng Nhật, nhiều format khác nhau
- **Migration:** Chuyển từ JSON sang MongoDB, từ local sang Cloudinary
- **Performance:** Tối ưu queries và calculations
- **Architecture:** Thiết kế kiến trúc để dễ maintain và mở rộng

**Câu hỏi 22:** Bạn học được gì từ dự án này?

**Câu trả lời mong đợi:**
- **Architecture:** Hiểu rõ MVC, Repository pattern, Service layer
- **Database:** MongoDB, indexing, query optimization
- **Security:** Password hashing, session management
- **Performance:** Caching, pagination, parallel queries
- **Best practices:** SOLID principles, code organization
- **Deployment:** Environment variables, .gitignore, documentation
- **Problem solving:** Phân tích và giải quyết các vấn đề phức tạp

---

## KẾT LUẬN

Dự án này thể hiện:
- ✅ Kiến trúc rõ ràng và có tổ chức
- ✅ Tuân thủ best practices
- ✅ Code quality tốt
- ✅ Security được quan tâm
- ✅ Performance được tối ưu
- ✅ Documentation đầy đủ
- ✅ Sẵn sàng deploy

Các điểm có thể cải thiện:
- ⚠️ Thêm unit tests và integration tests
- ⚠️ Thêm error logging service
- ⚠️ Thêm API layer cho mobile app
- ⚠️ Cải thiện buff/debuff parsing
- ⚠️ Thêm monitoring và analytics







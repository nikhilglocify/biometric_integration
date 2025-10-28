# ESSL Biometric Backend

A minimal Node.js backend using Express + Sequelize + PostgreSQL to handle biometric punch data from ESSL devices.

## 🚀 Quick Start

### Prerequisites

- Node.js (v14 or higher)
- PostgreSQL (v12 or higher)
- npm or yarn

### Installation

1. **Clone and setup the project:**
   ```bash
   git clone <your-repo-url>
   cd essl-biometric-backend
   npm install
   ```

2. **Configure environment variables:**
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` with your database credentials:
   ```env
   DB_HOST=localhost
   DB_PORT=5432
   DB_NAME=essl_biometric
   DB_USER=postgres
   DB_PASSWORD=your_password_here
   PORT=3000
   NODE_ENV=development
   ```

3. **Setup PostgreSQL database:**
   ```sql
   CREATE DATABASE essl_biometric;
   ```

4. **Start the server:**
   ```bash
   npm start
   ```

   For development with auto-restart:
   ```bash
   npm run dev
   ```

## 📡 API Endpoints

### Health Check
```http
GET /health
```

**Response:**
```json
{
  "status": "OK",
  "timestamp": "2024-01-15T10:30:00.000Z",
  "uptime": 3600
}
```

### Record Punch Data
```http
POST /api/punch
Content-Type: application/json
```

**Request Body:**
```json
{
  "employeeId": "EMP001",
  "deviceId": "DEVICE_001",
  "punchTime": "2024-01-15T10:30:00.000Z",
  "punchType": "IN",
  "biometricType": "FINGERPRINT",
  "verificationMode": 1,
  "workCode": "REGULAR",
  "rawData": {
    "additional": "data"
  }
}
```

**Response (Success):**
```json
{
  "success": true,
  "message": "Punch data recorded successfully",
  "data": {
    "id": 1,
    "employeeId": "EMP001",
    "punchTime": "2024-01-15T10:30:00.000Z",
    "punchType": "IN"
  }
}
```

**Response (Error):**
```json
{
  "success": false,
  "error": "Missing required fields: employeeId, deviceId, punchTime"
}
```

### Get Punch History
```http
GET /api/punches?employeeId=EMP001&limit=50&offset=0
```

**Query Parameters:**
- `employeeId` (optional): Filter by employee ID
- `deviceId` (optional): Filter by device ID
- `limit` (optional): Number of records to return (default: 50)
- `offset` (optional): Number of records to skip (default: 0)

## 🗄️ Database Schema

### BiometricPunch Table

| Column | Type | Description |
|--------|------|-------------|
| id | INTEGER | Primary key (auto-increment) |
| employee_id | VARCHAR(50) | Employee ID from ESSL device |
| device_id | VARCHAR(50) | ESSL device identifier |
| punch_time | TIMESTAMP | Timestamp of the punch |
| punch_type | ENUM | Type: IN, OUT, BREAK_IN, BREAK_OUT |
| biometric_type | ENUM | Type: FINGERPRINT, FACE, CARD, PASSWORD |
| verification_mode | INTEGER | Verification mode from device |
| work_code | VARCHAR(20) | Work code if applicable |
| raw_data | JSONB | Raw data from ESSL device |
| ip_address | VARCHAR(45) | IP address of the ESSL device |
| created_at | TIMESTAMP | Record creation timestamp |
| updated_at | TIMESTAMP | Record update timestamp |

## 🔧 Configuration

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `DB_HOST` | PostgreSQL host | localhost |
| `DB_PORT` | PostgreSQL port | 5432 |
| `DB_NAME` | Database name | essl_biometric |
| `DB_USER` | Database username | postgres |
| `DB_PASSWORD` | Database password | (required) |
| `PORT` | Server port | 3000 |
| `NODE_ENV` | Environment | development |
| `ESSL_API_KEY` | API key for authentication | (optional) |
| `ESSL_DEVICE_ID` | Default device ID | (optional) |

## 🧪 Testing

### Test with curl

1. **Health check:**
   ```bash
   curl http://localhost:3000/health
   ```

2. **Record a punch:**
   ```bash
   curl -X POST http://localhost:3000/api/punch \
     -H "Content-Type: application/json" \
     -d '{
       "employeeId": "EMP001",
       "deviceId": "DEVICE_001",
       "punchTime": "2024-01-15T10:30:00.000Z",
       "punchType": "IN",
       "biometricType": "FINGERPRINT"
     }'
   ```

3. **Get punch history:**
   ```bash
   curl http://localhost:3000/api/punches?employeeId=EMP001
   ```

## 📁 Project Structure

```
essl-biometric-backend/
├── config/
│   └── database.js          # Database configuration
├── models/
│   └── BiometricPunch.js    # Sequelize model
├── .env.example             # Environment variables template
├── package.json             # Dependencies and scripts
├── server.js                # Main server file
└── README.md                # This file
```

## 🚨 Error Handling

The API includes comprehensive error handling:

- **400 Bad Request**: Missing required fields or invalid data
- **500 Internal Server Error**: Database errors or server issues
- **404 Not Found**: Invalid endpoints

All error responses follow this format:
```json
{
  "success": false,
  "error": "Error message",
  "details": "Additional details (development only)"
}
```

## 🔒 Security Considerations

- Input validation on all endpoints
- SQL injection protection via Sequelize ORM
- CORS enabled for cross-origin requests
- Request size limits (10MB)
- IP address logging for audit trails

## 📝 Logging

The server logs:
- All incoming requests with timestamps
- Successful punch recordings
- Database connection status
- Error messages with details

## 🛠️ Development

### Adding New Features

1. **New Models**: Add to `models/` directory
2. **New Routes**: Add to `server.js` or create separate route files
3. **Database Changes**: Update the model and run migrations

### Database Migrations

For production deployments, consider using Sequelize migrations:

```bash
npx sequelize-cli init
npx sequelize-cli migration:generate --name create-biometric-punches
```

## 📞 Support

For issues or questions:
1. Check the logs for error details
2. Verify database connection
3. Ensure all environment variables are set correctly
4. Check PostgreSQL service is running

---

**Built with ❤️ for ESSL biometric device integration**

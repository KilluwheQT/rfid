# 🎢 FantasyLand RFID Management System

A modern, comprehensive amusement park management system built with **Next.js 14**, **Firebase**, and **Tailwind CSS**. Features role-based access control, real-time analytics, and seamless RFID card management.

## ✨ Features

### 🔐 Role-Based Access Control
- **Administrator**: Complete analytics dashboard, user management, revenue tracking
- **Cashier**: RFID card lookup, credit management, transaction processing  
- **Ride Operator**: RFID scanning, access control, ride logging
- **Guest**: Balance checking, transaction history viewing

### 🎨 Modern UI/UX
- Beautiful purple gradient theme (`#667eea` → `#764ba2`)
- Responsive design (desktop, tablet, mobile)
- Smooth animations with Framer Motion
- Intuitive sidebar navigation

### 📊 Real-Time Analytics
- Revenue tracking and trends
- Ride popularity charts
- Live transaction monitoring
- Exportable reports

### 🏷️ RFID Management
- Card lookup and balance checking
- Credit top-ups and refunds
- New card issuance
- Transaction history tracking

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ 
- Firebase account
- Git

### Installation

1. **Clone the repository**
```bash
git clone <repository-url>
cd rfid
```

2. **Install dependencies**
```bash
npx npm install
```

3. **Set up Firebase**
- Create a new Firebase project
- Enable Firestore and Authentication
- Update `lib/firebase.js` with your config

4. **Run the development server**
```bash
npx npm run dev
```

5. **Open your browser**
Navigate to [http://localhost:3000](http://localhost:3000)

## 👥 Demo Accounts

Use these pre-configured accounts to test different roles:

| Role | Email | Password |
|------|-------|----------|
| **Administrator** | admin@fantasyland.com | #admin123# |
| **Cashier** | cashier@fantasyland.com | cashier123 |
| **Ride Operator** | operator@fantasyland.com | operator123 |
| **Guest** | guest@fantasyland.com | guest123 |

## 🏗️ Project Structure

```
rfid/
├── app/                    # Next.js App Router
│   ├── admin/             # Admin dashboard
│   ├── cashier/           # Cashier interface
│   ├── operator/          # Ride operator tools
│   ├── guest/             # Guest portal
│   ├── login/             # Authentication
│   └── api/               # API routes
├── components/            # Reusable components
│   ├── layout/           # Layout components
│   └── ui/               # UI components
├── lib/                  # Utilities
│   ├── auth.js          # Authentication logic
│   └── firebase.js      # Firebase configuration
└── public/              # Static assets
```

## 🛠️ Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Database**: Firebase Firestore
- **Authentication**: Firebase Auth
- **Styling**: Tailwind CSS
- **Charts**: Recharts
- **Animations**: Framer Motion
- **Icons**: Lucide React

## 📱 Key Features

### Admin Dashboard
- Revenue analytics with interactive charts
- User management and role assignment
- Ride popularity tracking
- Transaction monitoring
- System configuration

### Cashier Interface
- RFID card lookup and management
- Credit top-ups and refunds
- New card issuance
- Transaction history
- Real-time balance updates

### Ride Operator Tools
- RFID card scanning simulation
- Access control (approve/deny)
- Ride cost deduction
- Activity logging
- Ride status monitoring

### Guest Portal
- Balance checking
- Transaction history
- Card information
- Help and support

## 🔧 Configuration

### Firebase Setup
1. Create a Firebase project
2. Enable Firestore and Authentication
3. Set up authentication providers
4. Configure Firestore security rules
5. Update `lib/firebase.js` with your config

### Environment Variables
Create a `.env.local` file:
```env
NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_auth_domain
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
```

## 🚀 Deployment

### Firebase Hosting
```bash
npx npm run build
firebase deploy
```

### Vercel
```bash
vercel --prod
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 🆘 Support

For support and questions:
- Create an issue on GitHub
- Contact the development team
- Check the documentation

---

**FantasyLand RFID Management System** - Transforming amusement park operations with modern technology! 🎡

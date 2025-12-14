const express = require('express');
// const mongoose = require('mongoose');
const cors = require('cors');
// const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const app = express();

// Middleware
app.use(cors({
    origin: ['http://localhost:5500', 'http://127.0.0.1:5500', 'http://localhost:3000'],
    credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static('uploads'));
// Serve static files from root directory
app.use(express.static('.'));

// Database Connection
// mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/event_management', {
//     useNewUrlParser: true,
//     useUnifiedTopology: true
// })
// .then(() => console.log('✅ MongoDB Connected'))
// .catch(err => console.error('❌ MongoDB Connection Error:', err));

// Models
// const User = require('./models/User');
// const Event = require('./models/Event');
// const Registration = require('./models/Registration');
// const Attendance = require('./models/Attendence');

// File Upload Configuration
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, 'uploads/');
    },
    filename: function (req, file, cb) {
        cb(null, Date.now() + path.extname(file.originalname));
    }
});
const upload = multer({ storage: storage });

// JWT Secret
const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-this-in-production';

// Auth Middleware
const authMiddleware = async (req, res, next) => {
    try {
        const token = req.header('Authorization')?.replace('Bearer ', '');
        if (!token) {
            throw new Error();
        }

        const decoded = jwt.verify(token, JWT_SECRET);

        // Hardcoded users for testing
        const users = [
            {
                _id: 'admin123',
                name: 'Admin User',
                email: 'admin@example.com',
                role: 'admin',
                studentId: undefined
            },
            {
                _id: 'student123',
                name: 'Student User',
                email: 'student@example.com',
                role: 'student',
                studentId: '2024CS001'
            }
        ];

        const user = users.find(u => u._id === decoded.userId);

        if (!user) {
            throw new Error();
        }

        req.user = user;
        req.token = token;
        next();
    } catch (error) {
        res.status(401).json({ message: 'Please authenticate' });
    }
};

// Admin Middleware
const adminMiddleware = async (req, res, next) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ message: 'Access denied. Admin only.' });
    }
    next();
};

app.post('/api/register', async (req, res) => {
    try {
        const { name, email, password, role, studentId } = req.body;

        // For demo purposes, just return success
        res.status(201).json({
            message: 'User registered successfully',
            token: 'demo-token',
            user: {
                id: 'demo-id',
                name,
                email,
                role: role || 'student',
                studentId: role === 'student' ? studentId : undefined
            }
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
});

app.post('/api/login', async (req, res) => {
    try {
        const { identifier, password, role } = req.body;

        // Hardcoded users for testing
        const users = [
            {
                _id: 'admin123',
                name: 'Admin User',
                email: 'admin@example.com',
                password: '$2a$10$hashedpassword', // 'admin' hashed
                role: 'admin',
                studentId: undefined
            },
            {
                _id: 'student123',
                name: 'Student User',
                email: 'student@example.com',
                password: '$2a$10$hashedpassword', // 'student' hashed
                role: 'student',
                studentId: '2024CS001'
            }
        ];

        // Find user by email or studentId
        const user = users.find(u =>
            u.email === identifier ||
            u.studentId === identifier
        );

        if (!user) {
            return res.status(400).json({ message: 'Invalid credentials' });
        }

        // Check role if specified
        if (role && user.role !== role) {
            return res.status(400).json({ message: `Access denied. Only ${role}s can login here.` });
        }

        // Check password (simple check for demo)
        const isPasswordValid = (password === 'admin' && user.role === 'admin') ||
                               (password === 'student' && user.role === 'student');
        if (!isPasswordValid) {
            return res.status(400).json({ message: 'Invalid credentials' });
        }

        // Generate token
        const token = jwt.sign({ userId: user._id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });

        res.json({
            message: 'Login successful',
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                studentId: user.studentId,
                avatar: user.avatar
            }
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
});

// ==================== EVENT ROUTES ====================
app.get('/api/events', async (req, res) => {
    try {
        // Mock events data for demo
        const events = [
            {
                _id: 'event1',
                title: 'Tech Conference 2024',
                description: 'Annual technology conference',
                date: '2024-12-15',
                time: '10:00',
                location: 'Main Auditorium',
                category: 'Technology',
                maxParticipants: 100,
                registrations: 45,
                status: 'upcoming'
            },
            {
                _id: 'event2',
                title: 'Cultural Fest',
                description: 'College cultural festival',
                date: '2024-11-20',
                time: '14:00',
                location: 'College Ground',
                category: 'Cultural',
                maxParticipants: 200,
                registrations: 120,
                status: 'upcoming'
            }
        ];
        res.json(events);
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});

// app.get('/api/events/:id', async (req, res) => {
//     try {
//         const event = await Event.findById(req.params.id);
//         if (!event) {
//             return res.status(404).json({ message: 'Event not found' });
//         }
//         res.json(event);
//     } catch (error) {
//         res.status(500).json({ message: 'Server error' });
//     }
// });

// app.post('/api/events', authMiddleware, adminMiddleware, upload.single('image'), async (req, res) => {
//     try {
//         const { title, description, date, time, location, category, maxParticipants, tags } = req.body;
        
//         const event = new Event({
//             title,
//             description,
//             date,
//             time,
//             location,
//             category,
//             maxParticipants,
//             tags: tags ? tags.split(',') : [],
//             image: req.file ? `/uploads/${req.file.filename}` : null,
//             createdBy: req.user._id
//         });
        
//         await event.save();
//         res.status(201).json(event);
//     } catch (error) {
//         console.error(error);
//         res.status(500).json({ message: 'Server error' });
//     }
// });

// app.put('/api/events/:id', authMiddleware, adminMiddleware, upload.single('image'), async (req, res) => {
//     try {
//         const updates = req.body;
//         if (req.file) {
//             updates.image = `/uploads/${req.file.filename}`;
//         }
//         if (updates.tags && typeof updates.tags === 'string') {
//             updates.tags = updates.tags.split(',');
//         }
        
//         const event = await Event.findByIdAndUpdate(req.params.id, updates, { new: true });
//         res.json(event);
//     } catch (error) {
//         res.status(500).json({ message: 'Server error' });
//     }
// });

// app.delete('/api/events/:id', authMiddleware, adminMiddleware, async (req, res) => {
//     try {
//         await Event.findByIdAndDelete(req.params.id);
//         await Registration.deleteMany({ event: req.params.id });
//         res.json({ message: 'Event deleted successfully' });
//     } catch (error) {
//         res.status(500).json({ message: 'Server error' });
//     }
// });

// ==================== REGISTRATION ROUTES ====================
app.get('/api/registrations', authMiddleware, async (req, res) => {
    try {
        // Mock registrations data for demo
        const registrations = [
            {
                _id: 'reg1',
                event: {
                    _id: 'event1',
                    title: 'Tech Conference 2024',
                    description: 'Annual technology conference',
                    date: '2024-12-15',
                    time: '10:00',
                    location: 'Main Auditorium',
                    category: 'Technology'
                },
                user: req.user._id,
                registeredAt: '2024-10-15T10:00:00Z'
            },
            {
                _id: 'reg2',
                event: {
                    _id: 'event2',
                    title: 'Cultural Fest',
                    description: 'College cultural festival',
                    date: '2024-11-20',
                    time: '14:00',
                    location: 'College Ground',
                    category: 'Cultural'
                },
                user: req.user._id,
                registeredAt: '2024-10-16T14:30:00Z'
            }
        ];

        // Filter registrations for current user
        const userRegistrations = registrations.filter(reg => reg.user === req.user._id);
        res.json(userRegistrations);
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});

app.post('/api/events/:id/register', authMiddleware, async (req, res) => {
    try {
        // Mock event registration
        const eventId = req.params.id;

        // Mock events data
        const events = [
            {
                _id: 'event1',
                title: 'Tech Conference 2024',
                maxParticipants: 100,
                registrations: 45
            },
            {
                _id: 'event2',
                title: 'Cultural Fest',
                maxParticipants: 200,
                registrations: 120
            }
        ];

        const event = events.find(e => e._id === eventId);
        if (!event) {
            return res.status(404).json({ message: 'Event not found' });
        }

        // Check if event is full
        if (event.maxParticipants && event.registrations >= event.maxParticipants) {
            return res.status(400).json({ message: 'Event is full' });
        }

        // Mock successful registration
        const registration = {
            _id: 'reg' + Date.now(),
            event: event,
            user: req.user._id,
            registeredAt: new Date().toISOString()
        };

        res.status(201).json(registration);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
});

app.delete('/api/registrations/:id', authMiddleware, async (req, res) => {
    try {
        // Mock registration deletion
        res.json({ message: 'Registration cancelled successfully' });
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});

// ==================== ATTENDANCE ROUTES ====================
// app.post('/api/events/:id/attendance', authMiddleware, adminMiddleware, async (req, res) => {
//     try {
//         const { userId, status } = req.body;
        
//         const attendance = new Attendance({
//             event: req.params.id,
//             user: userId,
//             status: status || 'present',
//             markedBy: req.user._id
//         });
        
//         await attendance.save();
//         res.status(201).json(attendance);
//     } catch (error) {
//         res.status(500).json({ message: 'Server error' });
//     }
// });

// app.get('/api/events/:id/attendance', authMiddleware, async (req, res) => {
//     try {
//         const attendance = await Attendance.find({ event: req.params.id }).populate('user', 'name email studentId');
//         res.json(attendance);
//     } catch (error) {
//         res.status(500).json({ message: 'Server error' });
//     }
// });

// ==================== USER ROUTES ====================
app.get('/api/profile', authMiddleware, async (req, res) => {
    try {
        // Return the user data from middleware
        res.json(req.user);
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});

// app.put('/api/profile', authMiddleware, upload.single('avatar'), async (req, res) => {
//     try {
//         const updates = req.body;
//         if (req.file) {
//             updates.avatar = `/uploads/${req.file.filename}`;
//         }
        
//         const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true }).select('-password');
//         res.json(user);
//     } catch (error) {
//         res.status(500).json({ message: 'Server error' });
//     }
// });

// ==================== DASHBOARD ROUTES ====================
app.get('/api/dashboard/stats', authMiddleware, async (req, res) => {
    try {
        // Mock stats data for demo
        const stats = {
            totalEvents: 5,
            totalUsers: 150,
            totalRegistrations: 320,
            userEvents: [
                {
                    _id: 'event1',
                    title: 'Tech Conference 2024',
                    date: '2024-12-15',
                    location: 'Main Auditorium',
                    registrations: 45
                },
                {
                    _id: 'event2',
                    title: 'Cultural Fest',
                    date: '2024-11-20',
                    location: 'College Ground',
                    registrations: 120
                }
            ],
            userRegistrations: req.user.role === 'student' ? [
                {
                    _id: 'reg1',
                    event: {
                        title: 'Tech Conference 2024',
                        date: '2024-12-15',
                        location: 'Main Auditorium'
                    },
                    registeredAt: '2024-10-15T10:00:00Z'
                }
            ] : []
        };

        res.json(stats);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
});

app.get('/api/dashboard/analytics', authMiddleware, adminMiddleware, async (req, res) => {
    try {
        // Mock analytics data for demo
        const analytics = {
            eventsByCategory: [
                { _id: 'Technology', count: 3 },
                { _id: 'Cultural', count: 2 },
                { _id: 'Sports', count: 1 }
            ],
            registrationsOverTime: [
                { _id: '2024-10-01', count: 15 },
                { _id: '2024-10-02', count: 22 },
                { _id: '2024-10-03', count: 18 },
                { _id: '2024-10-04', count: 25 },
                { _id: '2024-10-05', count: 30 }
            ],
            userRoles: [
                { _id: 'student', count: 145 },
                { _id: 'admin', count: 5 }
            ],
            upcomingEvents: [
                {
                    _id: 'event1',
                    title: 'Tech Conference 2024',
                    date: '2024-12-15',
                    location: 'Main Auditorium'
                },
                {
                    _id: 'event2',
                    title: 'Cultural Fest',
                    date: '2024-11-20',
                    location: 'College Ground'
                }
            ]
        };

        res.json(analytics);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
});

// ==================== ADMIN ROUTES ====================
app.get('/api/admin/users', authMiddleware, adminMiddleware, async (req, res) => {
    try {
        // Mock users data for demo
        const users = [
            {
                _id: 'admin123',
                name: 'Admin User',
                email: 'admin@example.com',
                role: 'admin',
                studentId: null
            },
            {
                _id: 'student123',
                name: 'Student User',
                email: 'student@example.com',
                role: 'student',
                studentId: '2024CS001'
            },
            {
                _id: 'student124',
                name: 'John Doe',
                email: 'john@example.com',
                role: 'student',
                studentId: '2024CS002'
            },
            {
                _id: 'student125',
                name: 'Jane Smith',
                email: 'jane@example.com',
                role: 'student',
                studentId: '2024CS003'
            }
        ];
        res.json(users);
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});

// app.get('/api/admin/registrations', authMiddleware, adminMiddleware, async (req, res) => {
//     try {
//         const registrations = await Registration.find()
//             .populate('user', 'name email studentId')
//             .populate('event', 'title date location');
//         res.json(registrations);
//     } catch (error) {
//         res.status(500).json({ message: 'Server error' });
//     }
// });

// ==================== STUDENT ROUTES ====================
// app.get('/api/student/events', authMiddleware, async (req, res) => {
//     try {
//         const events = await Event.find({ date: { $gte: new Date() } }).sort({ date: 1 });
        
//         // Check which events user is registered for
//         const registrations = await Registration.find({ user: req.user._id });
//         const registeredEventIds = registrations.map(r => r.event.toString());
        
//         const eventsWithRegistration = events.map(event => ({
//             ...event.toObject(),
//             isRegistered: registeredEventIds.includes(event._id.toString()),
//             registrationId: registrations.find(r => r.event.toString() === event._id.toString())?._id
//         }));
        
//         res.json(eventsWithRegistration);
//     } catch (error) {
//         console.error(error);
//         res.status(500).json({ message: 'Server error' });
//     }
// });

// app.get('/api/student/registrations', authMiddleware, async (req, res) => {
//     try {
//         const registrations = await Registration.find({ user: req.user._id })
//             .populate('event')
//             .sort({ registeredAt: -1 });
//         res.json(registrations);
//     } catch (error) {
//         res.status(500).json({ message: 'Server error' });
//     }
// });

// ==================== FILE UPLOAD ROUTE ====================
app.post('/api/upload', authMiddleware, upload.single('file'), (req, res) => {
    if (!req.file) {
        return res.status(400).json({ message: 'No file uploaded' });
    }
    res.json({
        url: `/uploads/${req.file.filename}`,
        filename: req.file.filename
    });
});

// Create uploads directory if it doesn't exist
if (!fs.existsSync('uploads')) {
    fs.mkdirSync('uploads');
}

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
    console.log(`📝 API Base URL: http://localhost:${PORT}`);
});
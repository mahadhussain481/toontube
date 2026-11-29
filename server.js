require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const multer = require('multer');
const path = require('path');
const Video = require('./models/Video');
const User = require('./models/User');

const app = express();
app.use(express.json());
app.use(express.static('public'));
app.use('/uploads', express.static('uploads'));

mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log('Connected to MongoDB Atlas'))
    .catch(err => console.error('DB Error:', err));

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, 'uploads/'),
    filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname))
});
const upload = multer({ storage: storage });

// --- USER AUTH ROUTES ---
app.post('/api/signup', async (req, res) => {
    try {
        const { name, handle, password } = req.body;
        const formattedHandle = handle.startsWith('@') ? handle : `@${handle}`;
        const avatar = `https://ui-avatars.com/api/?background=ff0000&color=fff&name=${encodeURIComponent(name)}`;
        
        const user = new User({ name, handle: formattedHandle, password, avatar });
        await user.save();
        res.status(201).json(user);
    } catch (err) {
        res.status(400).json({ error: 'Handle already taken or invalid data!' });
    }
});

app.post('/api/login', async (req, res) => {
    try {
        const { handle, password } = req.body;
        const formattedHandle = handle.startsWith('@') ? handle : `@${handle}`;
        const user = await User.findOne({ handle: formattedHandle, password });
        if (!user) return res.status(401).json({ error: 'Invalid handle or password' });
        res.status(200).json(user);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// --- VIDEO ROUTES ---
app.post('/api/videos', upload.single('videoFile'), async (req, res) => {
    try {
        const { title, description, category, isShort, uploaderName, uploaderHandle, uploaderAvatar } = req.body;
        const videoUrl = `/uploads/${req.file.filename}`;

        const newVideo = new Video({
            title,
            description,
            category: category || 'Home',
            isShort: isShort === 'true',
            videoUrl,
            uploaderName: uploaderName || 'Anonymous',
            uploaderHandle: uploaderHandle || '@user',
            uploaderAvatar: uploaderAvatar || 'https://ui-avatars.com/api/?name=U'
        });
        await newVideo.save();
        res.status(201).json(newVideo);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

app.get('/api/videos', async (req, res) => {
    try {
        const { search, category, uploaderHandle } = req.query;
        let query = {};
        if (search) query.title = { $regex: search, $options: 'i' };
        if (category && category !== 'Home') query.category = category;
        if (uploaderHandle) query.uploaderHandle = uploaderHandle;

        const videos = await Video.find(query).sort({ createdAt: -1 });
        res.status(200).json(videos);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/videos/:id/like', async (req, res) => {
    try {
        const video = await Video.findByIdAndUpdate(req.params.id, { $inc: { likes: 1 } }, { new: true });
        res.status(200).json(video);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.delete('/api/videos/:id', async (req, res) => {
    try {
        await Video.findByIdAndDelete(req.params.id);
        res.status(200).json({ message: "Deleted" });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});
// Update User Profile Route
app.put('/api/users/:handle', async (req, res) => {
    try {
        const { name, avatar } = req.body;
        
        // MongoDB mein user dhoond kar update karein
        const updatedUser = await User.findOneAndUpdate(
            { handle: req.params.handle },
            { name, avatar },
            { new: true } // Updated data wapas bhejne ke liye
        );

        if (!updatedUser) {
            return res.status(404).json({ error: 'User nahi mila!' });
        }

        res.json(updatedUser);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error agaya' });
    }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
});
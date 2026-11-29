const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    name: { type: String, required: true },
    handle: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    avatar: { type: String, default: 'https://ui-avatars.com/api/?background=random&name=User' }
});

module.exports = mongoose.model('User', userSchema);
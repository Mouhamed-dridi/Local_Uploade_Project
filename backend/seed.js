require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const File = require('./models/File');

async function seed() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('MongoDB connected successfully');

    const existing = await User.findOne({ email: 'admin@localupload.com' });
    if (existing) {
      console.log('Admin account already exists:', existing.email);
    } else {
      const admin = new User({
        name: 'admin',
        email: 'admin@localupload.com',
        password: 'admin123',
        role: 'admin',
      });
      await admin.save();
      console.log('Admin account created:', admin.email, '(role:', admin.role + ')');
    }

    const userCount = await User.countDocuments();
    const fileCount = await File.countDocuments();
    console.log('Database stats - Users:', userCount, '| Files:', fileCount);

    const collections = await mongoose.connection.db.listCollections().toArray();
    console.log('Collections:', collections.map(c => c.name).join(', '));

    await mongoose.disconnect();
    console.log('Done. MongoDB disconnected.');
  } catch (err) {
    console.error('Error:', err.message);
    process.exit(1);
  }
}

seed();

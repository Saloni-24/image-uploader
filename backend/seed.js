/**
 * Seed Script — creates a demo user for assignment submission
 * Run: node seed.js
 */

const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config();

const User = require('./models/User');
const Folder = require('./models/Folder');
const Image = require('./models/Image');

async function seed() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to MongoDB...');

  // Remove existing demo user
  const existing = await User.findOne({ email: 'demo@dobbyads.com' });
  if (existing) {
    await Folder.deleteMany({ owner: existing._id });
    await Image.deleteMany({ owner: existing._id });
    await User.deleteOne({ _id: existing._id });
    console.log('Removed old demo user');
  }

  // Create demo user
  const user = await User.create({
    name: 'Demo User',
    email: 'demo@dobbyads.com',
    password: 'demo1234',
  });
  console.log('✅ Demo user created:', user.email);

  // Create folder structure
  const projects = await Folder.create({
    name: 'Projects',
    owner: user._id,
    parent: null,
    path: '',
    depth: 0,
  });

  const campaigns = await Folder.create({
    name: 'Campaigns',
    owner: user._id,
    parent: projects._id,
    path: `${projects._id}`,
    depth: 1,
  });

  const social = await Folder.create({
    name: 'Social Media',
    owner: user._id,
    parent: null,
    path: '',
    depth: 0,
  });

  const banners = await Folder.create({
    name: 'Banners',
    owner: user._id,
    parent: social._id,
    path: `${social._id}`,
    depth: 1,
  });

  // Add sample images (placeholder URLs)
  await Image.create([
    {
      name: 'Summer Campaign Hero',
      url: 'https://picsum.photos/seed/dobby1/800/600',
      size: 245000,
      mimeType: 'image/jpeg',
      folder: campaigns._id,
      owner: user._id,
    },
    {
      name: 'Product Launch Banner',
      url: 'https://picsum.photos/seed/dobby2/800/400',
      size: 182000,
      mimeType: 'image/jpeg',
      folder: campaigns._id,
      owner: user._id,
    },
    {
      name: 'Instagram Story',
      url: 'https://picsum.photos/seed/dobby3/400/700',
      size: 120000,
      mimeType: 'image/jpeg',
      folder: banners._id,
      owner: user._id,
    },
  ]);

  console.log('✅ Demo folders and images seeded');
  console.log('\n📋 Login Credentials:');
  console.log('   Email:    demo@dobbyads.com');
  console.log('   Password: demo1234\n');

  await mongoose.disconnect();
}

seed().catch(err => { console.error(err); process.exit(1); });

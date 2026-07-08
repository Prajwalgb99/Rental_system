// backend/seed.js
const mongoose = require('mongoose');
require('dotenv').config();

const User = require('./models/User');
const Property = require('./models/Property');
const Booking = require('./models/Booking');
const Review = require('./models/Review');

const mockUsers = [
  {
    name: 'Rajesh Kumar',
    email: 'owner1@example.com',
    password: 'password123',
    role: 'owner',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&q=80'
  },
  {
    name: 'Priya Sharma',
    email: 'owner2@example.com',
    password: 'password123',
    role: 'owner',
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&q=80'
  },
  {
    name: 'Amit Patel',
    email: 'tenant1@example.com',
    password: 'password123',
    role: 'tenant',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&q=80'
  },
  {
    name: 'Sneha Reddy',
    email: 'tenant2@example.com',
    password: 'password123',
    role: 'tenant',
    avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&q=80'
  },
  {
    name: 'Vikram Singh',
    email: 'tenant3@example.com',
    password: 'password123',
    role: 'tenant',
    avatar: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=150&q=80'
  }
];

const getPropertiesData = (owners) => [
  {
    title: 'Independent 3BHK House in JP Nagar',
    description: 'Well-maintained independent house with private parking, terrace, garden, spacious living room, and peaceful residential surroundings.',
    location: 'JP Nagar, Bengaluru',
    rent: 35000,
    bedrooms: 3,
    bathrooms: 2,
    propertyType: 'house',
    images: [
      'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?w=800&q=80',
      'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=800&q=80'
    ],
    availability: false, // Mark unavailable since it has an approved booking in seed
    ownerId: owners[0]._id
  },
  {
    title: 'Luxury 2BHK Apartment in Indiranagar',
    description: 'Modern apartment close to Metro station. Features 24/7 power backup, modular kitchen, wooden flooring in master bedroom, and semi-furnished closets.',
    location: 'Indiranagar, Bengaluru',
    rent: 45000,
    bedrooms: 2,
    bathrooms: 2,
    propertyType: 'apartment',
    images: [
      'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=800&q=80',
      'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=800&q=80'
    ],
    availability: true,
    ownerId: owners[0]._id
  },
  {
    title: 'Premium 4BHK Villa in Whitefield',
    description: 'Splendid gated community villa. Comes with private backyard lawn, servant quarters, home theatre room, central AC, solar power heater, and double garage parking.',
    location: 'Whitefield, Bengaluru',
    rent: 85000,
    bedrooms: 4,
    bathrooms: 4,
    propertyType: 'villa',
    images: [
      'https://images.unsplash.com/photo-1613977257363-707ba9348227?w=800&q=80',
      'https://images.unsplash.com/photo-1582268611958-ebfd161ef9cf?w=800&q=80'
    ],
    availability: true,
    ownerId: owners[1]._id
  },
  {
    title: 'Cozy 1BHK Studio in Koramangala',
    description: 'Perfect for young professionals or students. Centrally located near major food hubs. Fully furnished with bed, study desk, AC, refrigerator, and high-speed Wi-Fi included.',
    location: 'Koramangala, Bengaluru',
    rent: 22000,
    bedrooms: 1,
    bathrooms: 1,
    propertyType: 'studio',
    images: [
      'https://images.unsplash.com/photo-1536376072261-38c75010e6c9?w=800&q=80'
    ],
    availability: true,
    ownerId: owners[1]._id
  },
  {
    title: 'Penthouse with Rooftop View in HSR Layout',
    description: 'Stunning top-floor penthouse with panoramic city views, huge terrace garden, modular fittings, private lift access, and high-end security.',
    location: 'HSR Layout, Bengaluru',
    rent: 60000,
    bedrooms: 3,
    bathrooms: 3,
    propertyType: 'apartment',
    images: [
      'https://images.unsplash.com/photo-1502672023488-70e25813eb80?w=800&q=80',
      'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=800&q=80'
    ],
    availability: false, // Mark unavailable since it has an approved booking in seed
    ownerId: owners[0]._id
  },
  {
    title: 'Compact 1BHK Apartment in Marathahalli',
    description: 'Affordable semi-furnished apartment near IT parks. Ideal for bachelors. Offers lift, security, and water supply.',
    location: 'Marathahalli, Bengaluru',
    rent: 18000,
    bedrooms: 1,
    bathrooms: 1,
    propertyType: 'apartment',
    images: [
      'https://images.unsplash.com/photo-1484154218962-a197022b5858?w=800&q=80'
    ],
    availability: true,
    ownerId: owners[0]._id
  },
  {
    title: 'Spacious 3BHK Apartment in Malleshwaram',
    description: 'Traditional yet modern flat in a prime residential locality. Close to schools, temples, and markets. Semi-furnished with spacious wardrobes.',
    location: 'Malleshwaram, Bengaluru',
    rent: 40000,
    bedrooms: 3,
    bathrooms: 3,
    propertyType: 'apartment',
    images: [
      'https://images.unsplash.com/photo-1560185007-c5ca9d2c014d?w=800&q=80'
    ],
    availability: true,
    ownerId: owners[1]._id
  },
  {
    title: 'Luxury 3BHK Villa near Manyata Tech Park',
    description: 'Gorgeous contemporary villa with sleek layouts, modular kitchen, smart home automated lights, private garden patio, and gym access.',
    location: 'Hebbal, Bengaluru',
    rent: 75000,
    bedrooms: 3,
    bathrooms: 3,
    propertyType: 'villa',
    images: [
      'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=800&q=80'
    ],
    availability: true,
    ownerId: owners[1]._id
  },
  {
    title: 'Cozy Studio Flat in Jayanagar',
    description: 'Renovated studio space in clean green neighbourhood. Walking distance to Jayanagar metro and parks. Semi-furnished.',
    location: 'Jayanagar, Bengaluru',
    rent: 19000,
    bedrooms: 1,
    bathrooms: 1,
    propertyType: 'studio',
    images: [
      'https://images.unsplash.com/photo-1505691938895-1758d7feb511?w=800&q=80'
    ],
    availability: true,
    ownerId: owners[0]._id
  },
  {
    title: 'Commercial Office Space in MG Road',
    description: 'Furnished office space suitable for startups/agencies (20-seater). Meeting rooms, server rack cabinet, pantry area, and central air conditioning.',
    location: 'MG Road, Bengaluru',
    rent: 120000,
    bedrooms: 1,
    bathrooms: 2,
    propertyType: 'commercial',
    images: [
      'https://images.unsplash.com/photo-1497366216548-37526070297c?w=800&q=80'
    ],
    availability: true,
    ownerId: owners[1]._id
  }
];

const getBookingsData = (tenants, properties) => [
  {
    propertyId: properties[0]._id, // JP Nagar House
    tenantId: tenants[0]._id, // Amit
    ownerId: properties[0].ownerId,
    moveInDate: new Date('2026-08-01'),
    duration: 12,
    status: 'approved',
    message: 'Hello, I am Amit. I work as a Software Engineer in Jayanagar. I would love to move in starting next month.'
  },
  {
    propertyId: properties[1]._id, // Indiranagar Appt
    tenantId: tenants[1]._id, // Sneha
    ownerId: properties[1].ownerId,
    moveInDate: new Date('2026-09-01'),
    duration: 11,
    status: 'pending',
    message: 'Hi, looking to rent this apartment with my roommate. We both work in IT.'
  },
  {
    propertyId: properties[2]._id, // Whitefield Villa
    tenantId: tenants[2]._id, // Vikram
    ownerId: properties[2].ownerId,
    moveInDate: new Date('2026-10-15'),
    duration: 24,
    status: 'pending',
    message: 'Greetings! I am looking for a spacious house for my family. This villa looks perfect.'
  },
  {
    propertyId: properties[3]._id, // Koramangala Studio
    tenantId: tenants[0]._id, // Amit
    ownerId: properties[3].ownerId,
    moveInDate: new Date('2026-08-15'),
    duration: 6,
    status: 'rejected',
    message: 'Hello, looking for a temporary place to stay for 6 months.'
  },
  {
    propertyId: properties[4]._id, // HSR Penthouse
    tenantId: tenants[1]._id, // Sneha
    ownerId: properties[4].ownerId,
    moveInDate: new Date('2026-08-10'),
    duration: 12,
    status: 'approved',
    message: 'Hi Priya, I really love the rooftop garden view. I am ready to deposit the amount immediately.'
  },
  {
    propertyId: properties[6]._id, // Malleshwaram Appt
    tenantId: tenants[2]._id, // Vikram
    ownerId: properties[6].ownerId,
    moveInDate: new Date('2026-09-01'),
    duration: 12,
    status: 'pending',
    message: 'We are a small family looking for a traditional neighborhood. Kindly check my request.'
  }
];

const getReviewsData = (tenants, properties) => [
  {
    propertyId: properties[0]._id,
    userId: tenants[1]._id, // Sneha
    rating: 5,
    comment: 'Excellent neighborhood, very peaceful, and the house has superb ventilation. Highly recommend!'
  },
  {
    propertyId: properties[0]._id,
    userId: tenants[2]._id, // Vikram
    rating: 4,
    comment: 'Lovely place and spacious parking. Minor issue with plumbing was resolved quickly by the owner.'
  },
  {
    propertyId: properties[1]._id,
    userId: tenants[0]._id, // Amit
    rating: 5,
    comment: 'Awesome location, right next to the best cafes. Connectivity to the metro is top-notch!'
  },
  {
    propertyId: properties[2]._id,
    userId: tenants[1]._id, // Sneha
    rating: 4,
    comment: 'Very luxurious and spacious villa. Ideal for families, though maintenance charges are slightly high.'
  },
  {
    propertyId: properties[3]._id,
    userId: tenants[2]._id, // Vikram
    rating: 3,
    comment: 'Good studio flat for the price, but it can get a bit noisy in the evenings due to the nearby main road.'
  }
];

const runSeeder = async () => {
  try {
    const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017/rental_db';
    console.log('Connecting to database:', mongoUri);
    await mongoose.connect(mongoUri);
    console.log('✅ Connected successfully!');

    // Clear existing collections
    console.log('Clearing existing database collections...');
    await Promise.all([
      User.deleteMany({}),
      Property.deleteMany({}),
      Booking.deleteMany({}),
      Review.deleteMany({})
    ]);
    console.log('✅ Databases cleared.');

    // Seed users
    console.log('Seeding users...');
    const users = [];
    for (const u of mockUsers) {
      // User.create uses pre-save hooks to hash passwords automatically
      const user = await User.create(u);
      users.push(user);
    }
    console.log(`✅ Seeded ${users.length} users successfully.`);

    const owners = users.filter((u) => u.role === 'owner');
    const tenants = users.filter((u) => u.role === 'tenant');

    // Seed properties
    console.log('Seeding properties...');
    const propertiesData = getPropertiesData(owners);
    const properties = await Property.insertMany(propertiesData);
    console.log(`✅ Seeded ${properties.length} properties successfully.`);

    // Seed bookings
    console.log('Seeding bookings...');
    const bookingsData = getBookingsData(tenants, properties);
    const bookings = await Booking.insertMany(bookingsData);
    console.log(`✅ Seeded ${bookings.length} bookings successfully.`);

    // Seed reviews
    console.log('Seeding reviews...');
    const reviewsData = getReviewsData(tenants, properties);
    let reviewsCount = 0;
    for (const r of reviewsData) {
      // Create reviews individually to trigger post-save average rating recalculation hooks
      await Review.create(r);
      reviewsCount++;
    }
    console.log(`✅ Seeded ${reviewsCount} reviews successfully.`);

    console.log('\n🌟 Database successfully seeded! Demo credentials:');
    console.log('===================================================');
    console.log('Role   | Email                 | Password');
    console.log('-------|-----------------------|-----------');
    console.log('Owner  | owner1@example.com    | password123');
    console.log('Owner  | owner2@example.com    | password123');
    console.log('Tenant | tenant1@example.com   | password123');
    console.log('Tenant | tenant2@example.com   | password123');
    console.log('Tenant | tenant3@example.com   | password123');
    console.log('===================================================');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error during seeding process:', error);
    process.exit(1);
  }
};

runSeeder();

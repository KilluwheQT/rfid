#!/usr/bin/env node

/**
 * Add Sample RFID Users Script
 * Run this script to add sample RFID users to your Firebase database
 * 
 * Usage: node scripts/add-sample-users.js
 */

import { addRfidUser, getAllRfidUsers } from '../lib/database.js';

const sampleUsers = [
  { tagId: 'RFID-001', name: 'John Smith', credits: 150 },
  { tagId: 'RFID-002', name: 'Sarah Johnson', credits: 200 },
  { tagId: 'RFID-003', name: 'Mike Davis', credits: 75 },
  { tagId: 'RFID-004', name: 'Emily Wilson', credits: 300 },
  { tagId: 'RFID-LOW', name: 'Bob Brown', credits: 25 }
];

async function main() {
  console.log('🚀 Adding sample RFID users to database...');
  console.log('');

  try {
    // Check if users already exist
    const existingUsers = await getAllRfidUsers();
    
    if (existingUsers.success && existingUsers.data.length > 0) {
      console.log('📋 Existing users found:');
      console.table(existingUsers.data.map(user => ({
        'Tag ID': user.tag_id,
        'Name': user.name,
        'Credits': user.credits
      })));
      console.log('');
    }

    // Add sample users
    console.log('➕ Adding sample users...');
    let addedCount = 0;
    
    for (const user of sampleUsers) {
      try {
        const result = await addRfidUser(user.tagId, user.name, user.credits);
        if (result.success) {
          console.log(`✅ Added user: ${user.name} (${user.tagId}) with ${user.credits} credits`);
          addedCount++;
        } else {
          console.log(`⚠️  Failed to add user ${user.name}: ${result.error}`);
        }
      } catch (error) {
        console.log(`❌ Error adding user ${user.name}: ${error.message}`);
      }
    }

    console.log('');
    console.log(`🎉 Successfully added ${addedCount} out of ${sampleUsers.length} users!`);
    
    // Display all users after adding
    if (addedCount > 0) {
      console.log('');
      console.log('📋 All users in database:');
      const allUsers = await getAllRfidUsers();
      if (allUsers.success) {
        console.table(allUsers.data.map(user => ({
          'Tag ID': user.tag_id,
          'Name': user.name,
          'Credits': user.credits
        })));
      }
    }
    
  } catch (error) {
    console.error('❌ Error during user creation:', error.message);
    process.exit(1);
  }
}

// Run the script
main().catch(console.error);

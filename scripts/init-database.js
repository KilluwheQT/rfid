#!/usr/bin/env node

/**
 * Database Initialization Script
 * Run this script to initialize your Firebase database with sample RFID users
 * 
 * Usage: node scripts/init-database.js
 */

import { initializeDatabase, getAllRfidUsers } from '../lib/database.js';

async function main() {
  console.log('🚀 Initializing Firebase database...');
  console.log('');

  try {
    // Initialize the database with sample data
    const result = await initializeDatabase();
    
    if (result.success) {
      console.log('✅ Database initialized successfully!');
      console.log('');
      
      // Display the created users
      console.log('📋 Sample users created:');
      const usersResult = await getAllRfidUsers();
      
      if (usersResult.success) {
        console.table(usersResult.data.map(user => ({
          'Tag ID': user.tag_id,
          'Name': user.name,
          'Credits': user.credits
        })));
      }
      
      console.log('');
      console.log('🎉 Your Firebase database is ready to use!');
      console.log('');
      console.log('Available functions in lib/database.js:');
      console.log('- getAllRfidUsers()');
      console.log('- getRfidUserByTag(tagId)');
      console.log('- addRfidUser(tagId, name, credits)');
      console.log('- updateUserCredits(tagId, newCredits)');
      console.log('- addCreditsToUser(tagId, creditsToAdd)');
      console.log('- deductCreditsFromUser(tagId, creditsToDeduct)');
      console.log('- deleteRfidUser(tagId)');
      console.log('- searchUsersByName(searchTerm)');
      
    } else {
      console.error('❌ Failed to initialize database:', result.error);
      process.exit(1);
    }
    
  } catch (error) {
    console.error('❌ Error during initialization:', error.message);
    process.exit(1);
  }
}

// Run the script
main().catch(console.error);

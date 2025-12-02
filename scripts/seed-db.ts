/* eslint-disable @typescript-eslint/no-unused-vars */
/**
 * Database seeding script
 * Populates the database with test data for development
 */

import { db } from '../src/lib/db/client';
import { users, links, collections } from '../src/lib/db/schema';

async function seed() {
  console.log('Seeding database...');

  // TODO: Add test users
  // TODO: Add test links
  // TODO: Add test collections

  console.log('Database seeded successfully!');
}

seed()
  .then(() => {
    process.exit(0);
  })
  .catch((error) => {
    console.error('Seeding failed:', error);
    process.exit(1);
  });

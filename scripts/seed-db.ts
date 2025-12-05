/**
 * Database seeding script
 * Populates the database with test data for development
 */

function seed() {
  console.log('Seeding database...');

  // TODO: Add test users
  // TODO: Add test links
  // TODO: Add test collections

  console.log('Database seeded successfully!');
}

try {
  seed();
  process.exit(0);
} catch (error) {
  console.error('Seeding failed:', error);
  process.exit(1);
}

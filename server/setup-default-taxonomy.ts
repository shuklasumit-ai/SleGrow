import { createDefaultTaxonomy } from './migrations/create-default-taxonomy';
import { db } from './db';
import { documentTaxonomy } from '../shared/schema';

async function setupDefaultTaxonomy() {
  try {
    // Check if taxonomy already exists
    const existingTaxonomy = await db.select().from(documentTaxonomy).limit(1);
    
    if (existingTaxonomy.length > 0) {
      console.log('Document taxonomy already exists, skipping creation.');
      return;
    }

    console.log('Setting up default document taxonomy...');
    await createDefaultTaxonomy();
    console.log('Default taxonomy setup completed successfully!');
    
  } catch (error) {
    console.error('Error setting up default taxonomy:', error);
    process.exit(1);
  }
}

// Run the setup
setupDefaultTaxonomy();
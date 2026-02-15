// This script uses Firebase Admin SDK to clear all data including Auth users
// Run with: node scripts/clearDatabase.js

import admin from 'firebase-admin';
import dotenv from 'dotenv';

// Load environment variables from .env file
dotenv.config();

// Firebase Admin SDK requires a service account
// You need to:
// 1. Go to Firebase Console > Project Settings > Service Accounts
// 2. Click "Generate new private key"
// 3. Save the JSON file as 'serviceAccount.json' in the scripts folder
// OR set the environment variables below

let serviceAccount;

try {
    // Try to load service account from file
    serviceAccount = await import('./serviceAccount.json', { assert: { type: 'json' } });
    serviceAccount = serviceAccount.default;
} catch {
    // Fall back to environment variables
    serviceAccount = {
        type: 'service_account',
        project_id: process.env.VITE_FIREBASE_PROJECT_ID,
        private_key_id: process.env.FIREBASE_PRIVATE_KEY_ID,
        private_key: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
        client_email: process.env.FIREBASE_CLIENT_EMAIL,
        client_id: process.env.FIREBASE_CLIENT_ID,
        auth_uri: 'https://accounts.google.com/o/oauth2/auth',
        token_uri: 'https://oauth2.googleapis.com/token',
    };
}

// Initialize Firebase Admin
if (!admin.apps.length) {
    admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
    });
}

const db = admin.firestore();
const auth = admin.auth();

const COLLECTIONS = ['messages', 'conversations', 'users', 'typing'];

async function clearCollection(collectionName) {
    const collectionRef = db.collection(collectionName);
    const snapshot = await collectionRef.get();

    if (snapshot.empty) {
        console.log(`No documents in ${collectionName}`);
        return 0;
    }

    const batch = db.batch();
    snapshot.docs.forEach((doc) => {
        batch.delete(doc.ref);
    });

    await batch.commit();
    console.log(`Deleted ${snapshot.size} documents from ${collectionName}`);
    return snapshot.size;
}

async function clearAuthUsers() {
    console.log('\n--- Clearing Firebase Auth Users ---');

    try {
        const listUsersResult = await auth.listUsers();

        if (listUsersResult.users.length === 0) {
            console.log('No Auth users found');
            return 0;
        }

        const uids = listUsersResult.users.map((user) => user.uid);
        await auth.deleteUsers(uids);
        console.log(`Deleted ${uids.length} Auth users`);
        return uids.length;
    } catch (error) {
        console.error('Error deleting Auth users:', error.message);
        return 0;
    }
}

async function clearDatabase() {
    console.log('Starting database cleanup...\n');

    let totalDeleted = 0;

    // Clear Firestore collections
    for (const collectionName of COLLECTIONS) {
        try {
            const deleted = await clearCollection(collectionName);
            totalDeleted += deleted;
        } catch (error) {
            console.error(`Error clearing ${collectionName}:`, error.message);
        }
    }

    // Clear Auth users
    const authDeleted = await clearAuthUsers();

    console.log(`\nTotal documents deleted: ${totalDeleted}`);
    console.log(`Total Auth users deleted: ${authDeleted}`);
    console.log('Database cleanup complete!');

    process.exit(0);
}

clearDatabase().catch((error) => {
    console.error('Error clearing database:', error);
    process.exit(1);
});

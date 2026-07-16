// ════════════════════════════════════════════════════════════════════════════
//  Test configuration — dummy Firebase + known password hashes
// ════════════════════════════════════════════════════════════════════════════

const FIREBASE_CONFIG = {
  apiKey: "TEST_API_KEY_12345",
  authDomain: "test-project.firebaseapp.com",
  projectId: "test-project",
  storageBucket: "test-project.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abcdef123456",
};

// SHA-256 of "testpw__lacave__v1"
const FAMILY_PASSWORD_HASH = "e766f19dc9fb7a220a4cf9c4cb495ea922f43078f0fce3eff367a0f35c9d941b";

// SHA-256 of "adminpw__lacave__v1"
const ADMIN_PASSWORD_HASH = "802ac5346f2651452d2e6c251b57e068b4feb2cc6b054cc70c407f8b68702b27";

const APP = {
  name: "La Cave",
  currency: "CHF",
  version: "2.0-test",
};

const manseryeok = require('manseryeok');

console.log("Testing manseryeok library...");

// Test Case: 1985-09-04 10:30
const date = new Date('1985-09-04T10:30:00');
const year = date.getFullYear();
const month = date.getMonth() + 1;
const day = date.getDate();
const hour = date.getHours();
const min = date.getMinutes();

// Check if manseryeok has a function to get Daewoon
// Note: Since I don't have types for manseryeok, I'll inspect the object.
console.log("Keys:", Object.keys(manseryeok));

// Try standard usage if documented or guessed
try {
    const result = manseryeok.getManse(year, month, day, hour, min);
    console.log("Result:", JSON.stringify(result, null, 2));
} catch (e) {
    console.error("Error calling getManse:", e.message);
    // Try alternatives
}

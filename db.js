const fs = require('fs');
const path = require('path');

// Render Environment Variable থেকে DB_PATH নেওয়া হচ্ছে, না থাকলে লোকাল ফাইল ব্যবহার করবে
const DB_FILE = process.env.DB_PATH || path.join(__dirname, 'otp_data.json');

// ডাটাবেস ফাইল লোড করা
function loadDb() {
    if (fs.existsSync(DB_FILE)) {
        try {
            const data = fs.readFileSync(DB_FILE, 'utf8');
            return data ? JSON.parse(data) : [];
        } catch (e) {
            console.error("Error reading DB file:", e);
            return [];
        }
    }
    return [];
}

// ডাটাবেস ফাইলে সেভ করা
function saveDb(data) {
    try {
        fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
    } catch (e) {
        console.error("Error writing to DB file:", e);
    }
}

function saveOtp(newOtp) {
    let otpDatabase = loadDb();

    // চেক করা হচ্ছে মেসেজটি আগে থেকেই ডাটাবেসে আছে কিনা
    const exists = otpDatabase.find(
        item => item.received_at === newOtp.received_at && 
                item.number === newOtp.number && 
                item.message === newOtp.message
    );

    if (!exists) {
        otpDatabase.push(newOtp);
        // সর্বোচ্চ ১০০০টি মেসেজ রাখবে
        if (otpDatabase.length > 1000) {
            otpDatabase.shift();
        }
        saveDb(otpDatabase);
        console.log("🆕 New OTP Received:", newOtp.message);
    }
}

function getOtps() {
    let otpDatabase = loadDb();
    // নতুনগুলো আগে দেখাবে
    return otpDatabase.sort((a, b) => new Date(b.received_at) - new Date(a.received_at));
}

module.exports = { saveOtp, getOtps };

const fs = require('fs');
const path = require('path');

const DB_FILE = path.join(__dirname, 'otp_data.json');

// ডাটাবেস ফাইল লোড করা
function loadDb() {
    if (fs.existsSync(DB_FILE)) {
        try {
            return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
        } catch (e) {
            return [];
        }
    }
    return [];
}

// ডাটাবেস ফাইলে সেভ করা
function saveDb(data) {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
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
        // সর্বোচ্চ ২০০টি মেসেজ রাখবে
        if (otpDatabase.length > 200) {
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

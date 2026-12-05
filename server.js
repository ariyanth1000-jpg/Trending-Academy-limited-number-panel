require('dotenv').config();
const express = require('express');
const axios = require('axios');
const path = require('path');
const { saveOtp, getOtps } = require('./db');

const app = express();
// Render নিজেই PORT অ্যাসাইন করে, তাই process.env.PORT ব্যবহার করা বাধ্যতামূলক
const PORT = process.env.PORT || 3000; 

const API_KEY = process.env.IVASMS_API_KEY; 
const API_URL = 'https://www.ivasms.com/api/v1/messages';

app.use(express.static(path.join(__dirname, 'public')));

// iVAS API থেকে নতুন OTP চেক করার ফাংশন
async function fetchNewOtps() {
    if (!API_KEY) {
        console.error("❌ API Key missing! Set IVASMS_API_KEY in Render Environment Variables.");
        return;
    }

    try {
        const today = new Date().toISOString().split('T')[0];
        const response = await axios.get(API_URL, {
            headers: {
                'Authorization': `Bearer ${API_KEY}`,
                'Accept': 'application/json'
            },
            params: {
                start_date: today,
                per_page: 50
            }
        });

        if (response.data && response.data.success) {
            const messages = response.data.data;
            // পুরাতন থেকে নতুন ক্রমে সেভ করা হচ্ছে
            const reversedMessages = messages.reverse(); 

            reversedMessages.forEach(msg => {
                saveOtp(msg); 
            });
        }
    } catch (error) {
        console.error("❌ Error fetching from iVAS API:", error.message);
    }
}

// প্রতি ২০ সেকেন্ড পর পর নতুন OTP চেক করবে (API রেট লিমিট ১০/মিনিট মনে রাখবেন)
setInterval(fetchNewOtps, 20000);

// সার্ভার চালু হওয়ার সাথে সাথে একবার চেক করবে
fetchNewOtps();

// ফ্রন্টএন্ডের জন্য API
app.get('/api/otps', (req, res) => {
    const otps = getOtps();
    res.json({ success: true, data: otps });
});

// হেলথ চেক (Render এর জন্য)
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
    console.log(`✅ Server running on port ${PORT}`);
});

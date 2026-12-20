const express = require('express');
const axios = require('axios');
const path = require('path');
const { saveOtp, getOtps } = require('./db');

const app = express();
const PORT = process.env.PORT || 3000; 

// Render-এর Environment Variable থেকে API Key নেওয়া হচ্ছে
const API_KEY = process.env.IVAS_KEY; 
const API_URL = 'https://www.ivasms.com/api/v1/messages';
// Poll Interval ডিফল্ট ১০ সেকেন্ড (আপনার স্ক্রিনশটে 10000 আছে)
const POLL_INTERVAL = parseInt(process.env.POLL_INTERVAL) || 10000; 

app.use(express.static(path.join(__dirname, 'public')));

// iVAS API থেকে নতুন OTP চেক করার ফাংশন
async function fetchNewOtps() {
    if (!API_KEY) {
        console.error("❌ API Key missing! Please check Environment Variables on Render.");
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
                per_page: 1000
            }
        });

        if (response.data && response.data.success) {
            const messages = response.data.data;
            // পুরাতন থেকে নতুন ক্রমে সেভ করা হচ্ছে
            const reversedMessages = messages.reverse(); 

            reversedMessages.forEach(msg => {
                saveOtp(msg); 
            });
        } else {
            console.log("API Response Error:", response.data);
        }
    } catch (error) {
        console.error("❌ Error fetching from iVAS API:", error.message);
        if(error.response) {
            console.error("Details:", error.response.data);
        }
    }
}

// Polling চালু করা
if (process.env.AUTO_POLL === 'true') {
    setInterval(fetchNewOtps, POLL_INTERVAL);
    fetchNewOtps(); // সার্ভার চালু হলেই একবার চেক করবে
    console.log(`✅ Auto-polling started every ${POLL_INTERVAL / 1000} seconds.`);
}

// ফ্রন্টএন্ডের জন্য API
app.get('/api/otps', (req, res) => {
    const otps = getOtps();
    res.json({ success: true, data: otps });
});

// মেইন পেজ
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
    console.log(`✅ Server running on port ${PORT}`);
});

require('dotenv').config();

const express = require('express');
const cors = require('cors');
const { createClient } = require('@supabase/supabase-js');

const app = express();

app.use(cors());
app.use(express.json());

// Connection to Supabase
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabaseKey) {
    throw new Error('Missing Supabase configuration');
}

const supabase = createClient(supabaseUrl, supabaseKey);

// Check if server is working
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', message: 'SmartDesk server is running!' });
});

// Get companies from database
app.get('/api/companies', async (req, res) => {
    const { data, error } = await supabase
        .from('companies')
        .select('id, name, service_area');

    if (error) {
console.error('Supabase error:', error.message, error.code);
        return res.status(500).json({ error: 'Database request failed' });
    }

    res.json(data);
});

// Start server
const PORT = process.env.PORT || 3001;

app.listen(PORT, () => {
    console.log(`SmartDesk server running on port ${PORT}`);
});

require('dotenv').config();

const express = require('express');
const cors = require('cors');
const { createClient } = require('@supabase/supabase-js');

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.static(require('path').join(__dirname, '../frontend')));

// Supabase configuration
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_PUBLISHABLE_KEY;
const supabaseSecretKey = process.env.SUPABASE_SECRET_KEY;

if (!supabaseUrl || !supabaseKey || !supabaseSecretKey) {
    throw new Error('Missing Supabase configuration');
}

// Regular Supabase connection
const supabase = createClient(supabaseUrl, supabaseKey);

// Admin connection - server side only
const adminSupabase = createClient(
    supabaseUrl,
    supabaseSecretKey,
    {
        auth: {
            autoRefreshToken: false,
            persistSession: false
        }
    }
);

// Check if server is working
app.get('/api/health', (req, res) => {
    res.json({
        status: 'ok',
        message: 'SmartDesk server is running!'
    });
});

// Get companies from database
app.get('/api/companies', async (req, res) => {
    const { data, error } = await supabase
        .from('companies')
        .select('id, name, service_area');

    if (error) {
        console.error('Supabase error:', error.message, error.code);

        return res.status(500).json({
            error: 'Database request failed'
        });
    }

    res.json(data);
});

// Get users - company managers only
app.get('/api/users', async (req, res) => {

    // Step 1: Check authentication token
    const authHeader = req.headers.authorization || '';
    const tokenMatch = /^Bearer\s+(\S+)$/i.exec(authHeader);
    const token = tokenMatch?.[1];

    if (!token) {
        return res.status(401).json({
            error: 'Login required'
        });
    }

    // Step 2: Verify logged-in user
    const {
        data: { user },
        error: authError
    } = await supabase.auth.getUser(token);

    if (authError || !user) {
        return res.status(401).json({
            error: 'Invalid token'
        });
    }

    // Step 3: Create a client with the user's permissions
    const userClient = createClient(supabaseUrl, supabaseKey, {
        global: {
            headers: {
                Authorization: `Bearer ${token}`
            }
        },
        auth: {
            autoRefreshToken: false,
            persistSession: false
        }
    });

    // Step 4: Read user's role and company
    const { data: profile, error: profileError } = await userClient
        .from('users')
        .select('role, company_id')
        .eq('id', user.id)
        .single();

    // Step 5: Allow only company managers
    if (
        profileError ||
        profile?.role !== 'manager' ||
        !profile.company_id
    ) {
        return res.status(403).json({
            error: 'Manager access required'
        });
    }

    // Step 6: Get users belonging to the manager's company
    const { data, error } = await adminSupabase
        .from('users')
        .select('id, full_name, role')
        .eq('company_id', profile.company_id);

    if (error) {
        console.error('Supabase error:', error.message, error.code);

        return res.status(500).json({
            error: 'Database request failed'
        });
    }

    // Step 7: Return company users
    res.json(data);
});

// Create a test ticket (Yosef)
app.post('/api/tickets', async (req, res) => {
    const { title, description, company_id } = req.body || {};

    if (
        typeof title !== 'string' || !title.trim() ||
        typeof description !== 'string' || !description.trim()
    ) {
        return res.status(400).json({
            error: 'title and description are required'
        });
    }

    const { data, error } = await adminSupabase
        .from('tickets')
        .insert({
            title: title.trim().slice(0, 200),
            description: description.trim().slice(0, 2000),
            company_id: company_id || null
        })
        .select('id, title, status, priority, created_at')
        .single();

    if (error) {
        console.error('Supabase error:', error.message, error.code);

        return res.status(500).json({
            error: 'Database request failed'
        });
    }

    res.status(201).json(data);
});

// Start server
// Start server
const PORT = process.env.PORT || 3001;

app.listen(PORT, () => {
    console.log(`SmartDesk server running on port ${PORT}`);
});
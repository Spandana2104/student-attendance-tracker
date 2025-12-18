// src/supabase.js
import { createClient } from '@supabase/supabase-js'

// 1. Find these in your Supabase project settings
const supabaseUrl = 'https://nzlauuxlchjvlroeimlh.supabase.co'
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im56bGF1dXhsY2hqdmxyb2VpbWxoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjI4OTI4MTcsImV4cCI6MjA3ODQ2ODgxN30.COLouKjgOC3woM1NoDxuEiJnPy_mketWBut222sj_3Q'
// 2. Create and export the client
export const supabase = createClient(supabaseUrl, supabaseKey)
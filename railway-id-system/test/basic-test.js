// Basic API test script
const axios = require('axios');

const API_BASE = 'http://localhost:5000/api';

const testAPI = async () => {
  try {
    console.log('🧪 Testing Railway ID System API...\n');

    // Test health endpoint
    console.log('1. Testing health endpoint...');
    const healthResponse = await axios.get(`${API_BASE}/health`);
    console.log('✅ Health check passed:', healthResponse.data);

    // Test login with Ch.OS credentials
    console.log('\n2. Testing Ch.OS login...');
    const loginResponse = await axios.post(`${API_BASE}/auth/login`, {
      username: 'chos_admin',
      password: 'password123'
    });
    console.log('✅ Ch.OS login successful');
    
    const chosToken = loginResponse.data.token;
    const headers = { Authorization: `Bearer ${chosToken}` };

    // Test getting stations
    console.log('\n3. Testing stations endpoint...');
    const stationsResponse = await axios.get(`${API_BASE}/stations`, { headers });
    console.log(`✅ Found ${stationsResponse.data.count} stations`);

    // Test getting stalls
    console.log('\n4. Testing stalls endpoint...');
    const stallsResponse = await axios.get(`${API_BASE}/stalls`, { headers });
    console.log(`✅ Found ${stallsResponse.data.count} stalls`);

    // Test licensee login
    console.log('\n5. Testing licensee login...');
    const licenseeLoginResponse = await axios.post(`${API_BASE}/auth/login`, {
      username: 'licensee001',
      password: 'password123'
    });
    console.log('✅ Licensee login successful');
    
    const licenseeToken = licenseeLoginResponse.data.token;
    const licenseeHeaders = { Authorization: `Bearer ${licenseeToken}` };

    // Test getting licensee applications
    console.log('\n6. Testing applications endpoint...');
    const applicationsResponse = await axios.get(`${API_BASE}/applications`, { 
      headers: licenseeHeaders 
    });
    console.log(`✅ Found ${applicationsResponse.data.count} applications for licensee`);

    console.log('\n🎉 All basic tests passed!');
    console.log('\n📝 Test Credentials:');
    console.log('Ch.OS: username=chos_admin, password=password123');
    console.log('ACM: username=acm_admin, password=password123');
    console.log('Licensee 1: username=licensee001, password=password123');
    console.log('Licensee 2: username=licensee002, password=password123');
    
    console.log('\n🌐 Access the application at: http://localhost:5000');

  } catch (error) {
    console.error('❌ Test failed:', error.response?.data || error.message);
    process.exit(1);
  }
};

// Run test if server is accessible
const checkServer = async () => {
  try {
    await axios.get(`${API_BASE}/health`);
    await testAPI();
  } catch (error) {
    console.log('⏳ Server not ready. Please start the server first:');
    console.log('   npm run dev');
    console.log('   OR');
    console.log('   ./scripts/start.sh --dev --seed');
  }
};

checkServer();
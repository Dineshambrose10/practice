// Test login functionality
const axios = require('axios');

const testLogin = async () => {
  try {
    console.log('🧪 Testing Railway ID System Login...\n');

    // Test health endpoint first
    try {
      const health = await axios.get('http://localhost:5000/api/health');
      console.log('✅ Server is running:', health.data);
    } catch (error) {
      console.log('❌ Server not responding. Please start the server:');
      console.log('   node start-simple.js');
      return;
    }

    // Test Ch.OS login
    console.log('\n🔐 Testing Ch.OS login...');
    const loginResponse = await axios.post('http://localhost:5000/api/auth/login', {
      username: 'chos_admin',
      password: 'password123'
    });

    if (loginResponse.data.token) {
      console.log('✅ Ch.OS login successful!');
      console.log('Token received:', loginResponse.data.token.substring(0, 20) + '...');
      console.log('User:', loginResponse.data.user);
    }

    // Test Licensee login
    console.log('\n🏪 Testing Licensee login...');
    const licenseeResponse = await axios.post('http://localhost:5000/api/auth/login', {
      username: 'licensee001',
      password: 'password123'
    });

    if (licenseeResponse.data.token) {
      console.log('✅ Licensee login successful!');
      console.log('User:', licenseeResponse.data.user);
    }

    console.log('\n🎉 All login tests passed!');
    console.log('🌐 You can now access the web interface at: http://localhost:5000');

  } catch (error) {
    console.error('❌ Login test failed:');
    if (error.response) {
      console.error('Status:', error.response.status);
      console.error('Error:', error.response.data);
    } else {
      console.error('Error:', error.message);
    }
    
    console.log('\n🔧 Troubleshooting steps:');
    console.log('1. Ensure MongoDB is running');
    console.log('2. Run: npm run seed');
    console.log('3. Start server: node start-simple.js');
    console.log('4. Wait 5 seconds and try again');
  }
};

testLogin();
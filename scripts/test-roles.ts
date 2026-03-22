const http = require('http');

async function test() {
  const res = await fetch('http://localhost:3000/api/roles');
  const roles = await res.json();
  console.log("Roles:", roles.map(r => ({ id: r.id, name: r.name })));

  if (roles.length > 0) {
    const role = roles.find(r => r.name === 'Admin'); // System role
    if (role) {
      console.log("Testing PUT on Admin role:", role.id);
      const putRes = await fetch(`http://localhost:3000/api/roles/${role.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ permissions: role.permissions })
      });
      const putData = await putRes.json();
      console.log("PUT status:", putRes.status, "data:", putData);
    }
    
    // Test custom role deletion if any exists
    const customRole = roles.find(r => !r.is_system);
    if (customRole) {
      console.log("Testing DELETE on custom role:", customRole.id, customRole.name);
      const delRes = await fetch(`http://localhost:3000/api/roles/${customRole.id}`, {
        method: 'DELETE'
      });
      const delData = await delRes.json();
      console.log("DELETE status:", delRes.status, "data:", delData);
    } else {
      console.log("No custom roles to delete.");
    }
  }
}

test();

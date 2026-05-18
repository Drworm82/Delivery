const fetch = require('node-fetch');

const trackingTokens = [
  'track_fda6208108d6',
  // agrega más tokens de prueba aquí
];

async function testTracking() {
  for (const token of trackingTokens) {
    try {
      const res = await fetch(`http://192.168.1.86:3000/orders/tracking/${token}`);
      if (!res.ok) {
        console.log(`${token}: ERROR HTTP ${res.status}`);
        continue;
      }
      const order = await res.json();
      const hasPickupCode = Object.prototype.hasOwnProperty.call(order, 'pickupCode');
      const shouldHaveDeliveryCode = order.status === 'picked_up';
      const hasDeliveryCode = !!order.deliveryCode;

      console.log(`Token: ${token}`);
      console.log(`  pickupCode presente? ${hasPickupCode ? '❌ Sí (error)' : '✅ No'}`);
      console.log(`  deliveryCode presente? ${hasDeliveryCode ? '✅ Sí' : '❌ No'}`);
      if (hasDeliveryCode && !shouldHaveDeliveryCode) {
        console.log(`  ⚠️ Atención: deliveryCode debería estar vacío para status ${order.status}`);
      }
      console.log('--------------------------');
    } catch (err) {
      console.error(`${token}: Error ->`, err.message);
    }
  }
}

testTracking();
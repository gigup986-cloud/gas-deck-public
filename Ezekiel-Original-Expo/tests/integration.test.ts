import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { isDemoSessionToken } from '../src/config/env.ts';
import { inferNigerianLocation } from '../src/utils/geo.ts';
import { mapBackendOrderToFrontend, mapBackendStatusToFrontend } from '../src/utils/orderMapper.ts';

describe('backend integration helpers', () => {
  it('identifies demo vs live session tokens accurately', () => {
    assert.equal(isDemoSessionToken(null), true);
    assert.equal(isDemoSessionToken(undefined), true);
    assert.equal(isDemoSessionToken('demo_token_123'), true);
    assert.equal(isDemoSessionToken('eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.abc.def'), false);
  });

  it('infers Nigerian state and coordinates from street/area lines', () => {
    const lekki = inferNigerianLocation('14 Admiralty Way, Lekki');
    assert.equal(lekki.area, 'Lekki');
    assert.equal(lekki.state, 'Lagos State');

    const abuja = inferNigerianLocation('Plot 42 Aminu Kano Crescent, Wuse II');
    assert.equal(abuja.area, 'Wuse');
    assert.equal(abuja.state, 'FCT Abuja');

    const custom = inferNigerianLocation('12 Custom St', { latitude: 6.51, longitude: 3.39, area: 'Yaba', state: 'Lagos State' });
    assert.equal(custom.latitude, 6.51);
    assert.equal(custom.longitude, 3.39);
    assert.equal(custom.area, 'Yaba');
  });

  it('maps backend 12.5 kg orders, online channels, status history, and completion PIN cleanly', () => {
    const mapped = mapBackendOrderToFrontend({
      id: 'ord_1',
      orderCode: 'GD-74219',
      cylinderSizeKg: 12.5,
      gasAmountKobo: 1850000,
      deliveryFeeKobo: 150000,
      serviceFeeKobo: 0,
      totalKobo: 2000000,
      paymentMethod: 'ONLINE_TRANSFER',
      onlineChannel: 'bank_transfer',
      paymentStatus: 'SUCCESSFUL',
      status: 'OUT_FOR_DELIVERY',
      completionPin: '654321',
      deliveryAddressId: 'addr_1',
      createdAt: '2026-11-24T10:00:00.000Z',
      customer: { fullName: 'Ezekiel Inyama', phoneNumber: '+2348012345678' },
      deliveryAddress: { streetAddress: '14 Choba Road', area: 'Alakahia', landmark: 'Opposite Total' },
      vendor: { id: 'ven_1', name: 'Choba LPG Hub', phone: '+2348099998888', deliveryTimeMin: '10-15 mins', pricePerKg: 1480 },
      statusHistory: [
        { toStatus: 'PAYMENT_CONFIRMED', createdAt: '2026-11-24T10:00:00.000Z' },
        { toStatus: 'VENDOR_ACCEPTED', createdAt: '2026-11-24T10:02:00.000Z' },
        { toStatus: 'OUT_FOR_DELIVERY', createdAt: '2026-11-24T10:05:00.000Z' },
      ],
    });

    assert.equal(mapped.kg, 12.5);
    assert.equal(mapped.subtotal, 18500);
    assert.equal(mapped.deliveryFee, 1500);
    assert.equal(mapped.total, 20000);
    assert.equal(mapped.paymentMethod, 'online');
    assert.equal(mapped.onlineMethod, 'bank_transfer');
    assert.equal(mapped.paymentStatus, 'confirmed');
    assert.equal(mapped.status, 'on_the_way');
    assert.equal(mapped.completionPin, '654321');
    assert.equal(mapped.etaMinutes[0], 10);
    assert.equal(mapped.etaMinutes[1], 15);
    assert.equal(mapped.timeline.length, 3);
  });

  it('distinguishes merchant decline reasons from customer cancellations', () => {
    assert.equal(mapBackendStatusToFrontend('CANCELLED', 'Out of stock'), 'declined');
    assert.equal(mapBackendStatusToFrontend('CANCELLED', 'Changed my mind'), 'cancelled');
    assert.equal(mapBackendStatusToFrontend('PENDING_PAYMENT'), 'placed');
    assert.equal(mapBackendStatusToFrontend('VENDOR_ACCEPTED'), 'accepted');
    assert.equal(mapBackendStatusToFrontend('DELIVERED'), 'delivered');
  });
});

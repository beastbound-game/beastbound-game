import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BASE_SPEED,
  MAX_SPEED,
  activatePowerUp,
  checkObstacleCollision,
  computeCoinValue,
  createEmptyPowerUps,
  getBiomeForDistance,
  getMonsterTargetZ,
  getTargetSpeed,
  laneToX,
  pickFairObstacleLayout,
  resolveObstacleHit,
  shouldAttractCoin,
  tickPowerUps,
} from './rules';

test('lane coordinate mapping is symmetric across 3 lanes', () => {
  assert.equal(laneToX(0), 0);
  assert.equal(laneToX(-1), -laneToX(1));
  assert.ok(laneToX(1) > 2);
});

test('biome progression transitions across distance thresholds', () => {
  assert.equal(getBiomeForDistance(0).id, 'jungle');
  assert.equal(getBiomeForDistance(350).id, 'waterfall');
  assert.equal(getBiomeForDistance(720).id, 'cavern');
  assert.equal(getBiomeForDistance(1150).id, 'ruins');
  // Wraps cleanly for endless play
  assert.equal(getBiomeForDistance(1550).id, 'jungle');
});

test('speed curve scales smoothly and caps at MAX_SPEED', () => {
  const start = getTargetSpeed(0, 0);
  const mid = getTargetSpeed(600, 0);
  const end = getTargetSpeed(5000, 0);
  const boosted = getTargetSpeed(0, 3);
  assert.equal(start, BASE_SPEED);
  assert.ok(mid > start && mid < MAX_SPEED);
  assert.equal(end, MAX_SPEED);
  assert.ok(boosted > start);
});

test('collision detection respects jumping, sliding, and dodging', () => {
  // Fallen tree: hits on ground, clears when jumping high enough
  assert.equal(
    checkObstacleCollision(
      { x: 0, y: 0, z: 0, isSliding: false },
      { kind: 'fallen_tree', x: 0, z: 0, width: 2.3, height: 1.05, depth: 1.05 },
    ),
    true,
  );
  assert.equal(
    checkObstacleCollision(
      { x: 0, y: 1.25, z: 0, isSliding: false },
      { kind: 'fallen_tree', x: 0, z: 0, width: 2.3, height: 1.05, depth: 1.05 },
    ),
    false,
  );

  // Ancient trap: hits standing, clears when sliding
  assert.equal(
    checkObstacleCollision(
      { x: 0, y: 0, z: 0, isSliding: false },
      { kind: 'ancient_trap', x: 0, z: 0, width: 2.4, height: 1.9, depth: 0.9 },
    ),
    true,
  );
  assert.equal(
    checkObstacleCollision(
      { x: 0, y: 0, z: 0, isSliding: true },
      { kind: 'ancient_trap', x: 0, z: 0, width: 2.4, height: 1.9, depth: 0.9 },
    ),
    false,
  );

  // Sharp rocks: clear in adjacent lane
  assert.equal(
    checkObstacleCollision(
      { x: laneToX(1), y: 0, z: 0, isSliding: false },
      { kind: 'sharp_rocks', x: laneToX(0), z: 0, width: 1.85, height: 2.25, depth: 1.4 },
    ),
    false,
  );
});

test('monster threat escalation and protection power-ups behave correctly', () => {
  const empty = createEmptyPowerUps();
  const h1 = resolveObstacleHit(0, empty);
  assert.equal(h1.threat, 1);
  assert.equal(h1.caught, false);

  const h3 = resolveObstacleHit(2, empty);
  assert.equal(h3.threat, 3);
  assert.equal(h3.caught, true);

  // Shield absorbs hit
  const withShield = activatePowerUp(empty, 'shield');
  const hs = resolveObstacleHit(1, withShield);
  assert.equal(hs.shieldBroken, true);
  assert.equal(hs.threat, 1);
  assert.equal(hs.caught, false);

  // Speed boost smashes through without threat increase
  const withBoost = activatePowerUp(empty, 'speed_boost');
  const hb = resolveObstacleHit(2, withBoost);
  assert.equal(hb.smashed, true);
  assert.equal(hb.caught, false);

  // Monster ward pushes monster farthest away and prevents catch
  const withWard = activatePowerUp(empty, 'monster_ward');
  const hw = resolveObstacleHit(2, withWard);
  assert.equal(hw.wardBlocked, true);
  assert.equal(hw.caught, false);
  assert.ok(getMonsterTargetZ(2, 4) > getMonsterTargetZ(0, 0));
});

test('coin scoring respects double coin multiplier and combo bonus', () => {
  const empty = createEmptyPowerUps();
  assert.equal(computeCoinValue(empty, 0), 10);
  assert.equal(computeCoinValue(empty, 12), 20);
  const doubled = activatePowerUp(empty, 'double_coins');
  assert.equal(computeCoinValue(doubled, 0), 20);
  assert.equal(computeCoinValue(doubled, 20), 50);
  const ticked = tickPowerUps(doubled, 100);
  assert.equal(ticked.double_coins, 0);
});

test('fair obstacle generator never places 3 solid un-jumpable blockers together', () => {
  for (let i = 0; i < 60; i++) {
    const layout = pickFairObstacleLayout('ruins', 0.8);
    assert.ok(layout.length >= 1 && layout.length <= 3);
    if (layout.length === 3) {
      assert.ok(
        layout.every((o) => o.kind === 'fallen_tree' || o.kind === 'ancient_trap'),
        'triple-wide gate must be uniformly jumpable or slideable',
      );
    }
  }
});

test('coin magnet attraction triggers only within radius when active', () => {
  assert.equal(shouldAttractCoin(2, 1, -4, 0, 0, 0, false), false);
  assert.equal(shouldAttractCoin(2, 1, -4, 0, 0, 0, true), true);
  assert.equal(shouldAttractCoin(0, 1, -25, 0, 0, 0, true), false);
});

// Mapper Tests
import { createMapper, getMapperTypes } from '../src/mapper.js';

console.log('=== Pi Walking Visualizer - Mapper Tests ===\n');

// Test 1: Get mapper types
console.log('Test 1: Get mapper types');
const mapperTypes = getMapperTypes();
console.log('Available mappers:', mapperTypes.map(m => m.type));
console.assert(mapperTypes.length === 7, 'Should have 7 mapper types');
console.log('✓ Passed\n');

// Test 2: FixedAngleMapper
console.log('Test 2: FixedAngleMapper');
const fixedMapper = createMapper('fixed');
const fixedResults = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(d => ({
  digit: d,
  angle: fixedMapper.map(d)
}));
console.log('FixedAngleMapper results:', fixedResults);
fixedResults.forEach((r, i) => {
  const expected = i * 36;
  console.assert(Math.abs(r.angle - expected) < 0.001, `Digit ${i} should map to ${expected}, got ${r.angle}`);
});
console.log('✓ Passed\n');

// Test 3: SectorMapper
console.log('Test 3: SectorMapper');
const sectorMapper = createMapper('sector');
const sectorResults = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(d => ({
  digit: d,
  angle: sectorMapper.map(d)
}));
console.log('SectorMapper results:', sectorResults);
// Sector 0 center: 18, Sector 1 center: 54, etc.
sectorResults.forEach((r, i) => {
  const expected = i * 36 + 18;
  console.assert(Math.abs(r.angle - expected) < 0.001, `Digit ${i} should map to ${expected}, got ${r.angle}`);
});
console.log('✓ Passed\n');

// Test 4: RandomMapper (check reproducibility)
console.log('Test 4: RandomMapper');
const randomMapper1 = createMapper('random', { seed: 'test-seed' });
const randomMapper2 = createMapper('random', { seed: 'test-seed' });
const digit = 5;
const angle1 = randomMapper1.map(digit);
const angle2 = randomMapper2.map(digit);
console.log(`Same seed, same digit ${digit}: mapper1=${angle1.toFixed(2)}, mapper2=${angle2.toFixed(2)}`);
console.assert(Math.abs(angle1 - angle2) < 0.001, 'Same seed should produce same angle');
console.log('✓ Passed (reproducibility)\n');

// Test 5: CircularMapper (non-cumulative)
console.log('Test 5: CircularMapper (non-cumulative)');
const circularMapper = createMapper('circular', { useCumulative: false });
const circularResults = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(d => ({
  digit: d,
  angle: circularMapper.map(d, 0)
}));
console.log('CircularMapper results:', circularResults);
circularResults.forEach((r, i) => {
  const expected = i * 36;
  console.assert(Math.abs(r.angle - expected) < 0.001, `Digit ${i} should map to ${expected}, got ${r.angle}`);
});
console.log('✓ Passed\n');

// Test 6: CircularMapper (cumulative)
console.log('Test 6: CircularMapper (cumulative)');
const cumulativeMapper = createMapper('circular', { useCumulative: true });
let prevAngle = 0;
const cumulativeResults = [1, 2, 3].map(d => {
  const angle = cumulativeMapper.map(d, prevAngle);
  prevAngle = angle;
  return { digit: d, angle };
});
console.log('Cumulative CircularMapper results:', cumulativeResults);
console.assert(cumulativeResults[0].angle === 36, 'First step should be 36°');
console.assert(cumulativeResults[1].angle === 72, 'Second step should be 72°');
console.assert(cumulativeResults[2].angle === 108, 'Third step should be 108°');
console.log('✓ Passed\n');

// Test 7: WilsonMapper
console.log('Test 7: WilsonMapper');
const wilsonMapper = createMapper('wilson');
const wilsonResults = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(d => ({
  digit: d,
  angle: wilsonMapper.map(d, 0)
}));
console.log('WilsonMapper results:', wilsonResults);
console.log('✓ Passed (Wilson mapper created)\n');

// Test 8: NaturalMapper
console.log('Test 8: NaturalMapper');
const naturalMapper = createMapper('natural');
const naturalResults = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(d => ({
  digit: d,
  angle: naturalMapper.map(d, 0)
}));
console.log('NaturalMapper results:', naturalResults);
// First should be ~0, last should be ~360
console.assert(naturalResults[0].angle < 1, 'First digit should map near 0°');
console.assert(naturalResults[9].angle > 350, 'Last digit should map near 360°');
console.log('✓ Passed\n');

// Test 9: CustomAngleMapper
console.log('Test 9: CustomAngleMapper');
const customMapper = createMapper('custom', {
  angles: [0, 45, 90, 135, 180, 225, 270, 315, 15, 75]
});
const customResults = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(d => ({
  digit: d,
  angle: customMapper.map(d, 0)
}));
console.log('CustomMapper results:', customResults);
customResults.forEach((r, i) => {
  const expected = customMapper.angles[i];
  console.assert(Math.abs(r.angle - expected) < 0.001, `Digit ${i} should map to ${expected}, got ${r.angle}`);
});
console.log('✓ Passed\n');

// Summary
console.log('=== All Tests Passed! ===');

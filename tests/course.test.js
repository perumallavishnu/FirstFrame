'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
global.window = {};
require('../js/physics.js');
require('../js/data.js');
const FF = window.FF;
FF.ui = {};
require('../js/lessons.js');
require('../js/lessons_b.js');
const { modules, list, practice } = FF.lessons;

test('course outline covers each lesson once in reading order', () => {
  const ids = list.map(l => l.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual(modules.flatMap(m => ids.slice(m.from, m.to)), ids);
});

test('every lesson has a reachable exercise and a complete answer key', () => {
  const targets = new Set(['camera', 'simulator', 'portfolio', 'missions', ...FF.SCENES.map(s => s.id)]);
  for (const lesson of list) {
    const [task, target, label] = practice[lesson.id];
    assert.ok(task && label && targets.has(target), lesson.id);
    assert.ok(lesson.quiz.length);
    for (const q of lesson.quiz) assert.ok(q.o[q.a] && q.why, lesson.id);
  }
});

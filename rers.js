//выучить css 100 вопросов, event loop, this, методы массивов объектов, типы данных
//
// oneOrValue(sum(twoOrValue())); // 3
// twoOrValue(sum(oneOrValue())); // 3
// oneOrValue(minus(oneOrValue())); // 0
// oneOrValue(minus(oneOrValue())); // 0
// twoOrValue(minus(oneOrValue())); // 1

//где-то должно быть замыкание

function oneOrValue(fn) {
  const value = 1;
  return typeof fn === 'function' ? fn(value) : value;
}

function twoOrValue(fn) {
  const value = 2;
  return typeof fn === 'function' ? fn(value) : value;
}

function sum(a) {
  return function (b) {
    return a + b;
  };
}

function minus(a) {
  return function (b) {
    return b - a;
  };
}
console.log(oneOrValue(sum(twoOrValue())));
console.log(twoOrValue(sum(oneOrValue())));
console.log(oneOrValue(minus(oneOrValue())));
console.log(twoOrValue(minus(oneOrValue())));

function log(firstValue) {
  const arr = []; // ← состояние цепочки
  arr.push(firstValue);

  function inner(nextValue) {
    if (!nextValue) {
      return arr;
    }
    arr.push(nextValue);
    return inner;
  }

  return inner;
}

const reactive = obj;

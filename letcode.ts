/*
Задача:

Дано целое число n. Имеется n комнат с номерами от 0 до n - 1.

Дан двумерный массив meetings, где meetings[i] = [start_i, end_i] означает,
что встреча должна пройти в полуинтервале времени [start_i, end_i).
Все значения start_i уникальны.

Встречи распределяются по комнатам следующим образом:

1. Каждая встреча проводится в незанятой комнате с наименьшим номером.
2. Если свободных комнат нет, встреча откладывается до освобождения комнаты.
   Отложенная встреча имеет ту же продолжительность, что и оригинальная.
3. Когда комната освобождается, приоритет на её получение имеют встречи
   с более ранним оригинальным временем начала.

Необходимо вернуть номер комнаты, в которой прошло наибольшее количество встреч.
Если таких комнат несколько, вернуть комнату с наименьшим номером.

Полуинтервал [a, b) включает время a, но не включает время b.

Пример 1:
n = 2, meetings = [[0,10],[1,5],[2,7],[3,4]]
Вывод: 0

Пример 2:
n = 3, meetings = [[1,20],[2,10],[3,5],[4,9],[6,8]]
Вывод: 1

Ограничения:
1 <= n <= 100
1 <= meetings.length <= 10^5
meetings[i].length == 2
0 <= start_i < end_i <= 5 * 10^5
Все значения start_i уникальны.
*/

function mostBooked(n: number, meetings: number[][]): number {}

const obj = { a: 1, b: 2, c: '3' };
function getValue<Obj extends object, Key extends keyof Obj>(obj: Obj, key: Key) {
  return obj[key];
}
getValue(obj, 'a'); // 1
getValue(obj, 'b'); // 2
getValue(obj, 'c'); // '3'

const arr1 = [2, 4, 6];
const arr2 = [1, 3, 5, 7, 8, 9];

const compareAndSort = (arr1: number[], arr2: number[]): number[] => {
  const res: number[] = [];
  let i = 0;
  let j = 0;
  while (i < arr1.length && j < arr2.length) {
    if (arr1[i] < arr2[j]) {
      res.push(arr1[i]);
      i++;
    } else {
      res.push(arr2[j]);
      j++;
    }
  }
  while (i < arr1.length) {
    res.push(arr1[i]);
  }

  while (j < arr2.length) {}
};

// console.log(compareAndSort(arr1, arr2));

let test = 0;
for (let i = 0; i < 3; i++) {
  test++;
  setTimeout(() => {
    console.log(test, i);
  }, 100);
}

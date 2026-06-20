/* ===========================================================
   ALGORITHMS.JS
   Each sorter is a generator function: sortGen(array) -> yields step objects.
   =========================================================== */

function* bubbleSortGen(arr) {
  const a = arr.slice();
  const n = a.length;
  const sorted = new Set();
  for (let i = 0; i < n - 1; i++) {
    let swappedAny = false;
    for (let j = 0; j < n - 1 - i; j++) {
      yield { array: a.slice(), compare: [j, j + 1], sorted: [...sorted], note: `Comparing positions ${j} and ${j + 1}` };
      if (a[j] > a[j + 1]) {
        [a[j], a[j + 1]] = [a[j + 1], a[j]];
        swappedAny = true;
        yield { array: a.slice(), swap: [j, j + 1], sorted: [...sorted], note: `Swapping — ${j} was larger than ${j + 1}` };
      }
    }
    sorted.add(n - 1 - i);
    yield { array: a.slice(), sorted: [...sorted], note: `Position ${n - 1 - i} is now in final place` };
    if (!swappedAny) break;
  }
  for (let i = 0; i < n; i++) sorted.add(i);
  yield { array: a.slice(), sorted: [...sorted], note: "Array fully sorted" };
}

function* selectionSortGen(arr) {
  const a = arr.slice();
  const n = a.length;
  const sorted = [];
  for (let i = 0; i < n; i++) {
    let minIdx = i;
    yield { array: a.slice(), compare: [i, minIdx], sorted: [...sorted], note: `Scanning for the smallest value from position ${i} onward` };
    for (let j = i + 1; j < n; j++) {
      yield { array: a.slice(), compare: [minIdx, j], sorted: [...sorted], note: `Comparing current minimum (pos ${minIdx}) with position ${j}` };
      if (a[j] < a[minIdx]) minIdx = j;
    }
    if (minIdx !== i) {
      [a[i], a[minIdx]] = [a[minIdx], a[i]];
      yield { array: a.slice(), swap: [i, minIdx], sorted: [...sorted], note: `Swapping smallest found into position ${i}` };
    }
    sorted.push(i);
    yield { array: a.slice(), sorted: [...sorted], note: `Position ${i} locked in` };
  }
  yield { array: a.slice(), sorted: a.map((_, i) => i), note: "Array fully sorted" };
}

function* insertionSortGen(arr) {
  const a = arr.slice();
  const n = a.length;
  yield { array: a.slice(), sorted: [0], note: "First element treated as a sorted run of length 1" };
  for (let i = 1; i < n; i++) {
    const key = a[i];
    let j = i - 1;
    yield { array: a.slice(), compare: [i, j], section: [0, i - 1], note: `Holding position ${i}, scanning sorted run to its left` };
    while (j >= 0 && a[j] > key) {
      a[j + 1] = a[j];
      yield { array: a.slice(), compare: [j, j + 1], section: [0, i], note: `Shifting ${a[j]} right to make room` };
      j--;
    }
    a[j + 1] = key;
    yield { array: a.slice(), sorted: Array.from({ length: i + 1 }, (_, k) => k), note: `Inserted ${key} into place` };
  }
  yield { array: a.slice(), sorted: a.map((_, i) => i), note: "Array fully sorted" };
}

function* mergeSortGen(arr) {
  const a = arr.slice();
  const n = a.length;

  function* merge(lo, mid, hi) {
    const left = a.slice(lo, mid + 1);
    const right = a.slice(mid + 1, hi + 1);
    let i = 0, j = 0, k = lo;
    yield { array: a.slice(), section: [lo, hi], note: `Merging two sorted runs [${lo}–${mid}] and [${mid + 1}–${hi}]` };
    while (i < left.length && j < right.length) {
      yield { array: a.slice(), compare: [lo + i, mid + 1 + j], section: [lo, hi], note: `Comparing ${left[i]} and ${right[j]}` };
      if (left[i] <= right[j]) { a[k] = left[i]; i++; }
      else { a[k] = right[j]; j++; }
      yield { array: a.slice(), write: k, section: [lo, hi], note: `Writing ${a[k]} into merged position ${k}` };
      k++;
    }
    while (i < left.length) { a[k] = left[i]; yield { array: a.slice(), write: k, section: [lo, hi], note: `Copying remaining left value` }; i++; k++; }
    while (j < right.length) { a[k] = right[j]; yield { array: a.slice(), write: k, section: [lo, hi], note: `Copying remaining right value` }; j++; k++; }
  }

  function* sort(lo, hi) {
    if (lo >= hi) return;
    const mid = Math.floor((lo + hi) / 2);
    yield { array: a.slice(), section: [lo, hi], note: `Splitting [${lo}–${hi}] at midpoint ${mid}` };
    yield* sort(lo, mid);
    yield* sort(mid + 1, hi);
    yield* merge(lo, mid, hi);
  }

  yield* sort(0, n - 1);
  yield { array: a.slice(), sorted: a.map((_, i) => i), note: "Array fully sorted" };
}

function* quickSortGen(arr) {
  const a = arr.slice();
  const n = a.length;
  const sortedSet = new Set();

  function* sort(lo, hi) {
    if (lo >= hi) {
      if (lo === hi) sortedSet.add(lo);
      return;
    }
    const pivotVal = a[hi];
    yield { array: a.slice(), pivot: hi, section: [lo, hi], sorted: [...sortedSet], note: `Choosing pivot ${pivotVal} (last element)` };
    let i = lo - 1;
    for (let j = lo; j < hi; j++) {
      yield { array: a.slice(), pivot: hi, compare: [j, hi], section: [lo, hi], sorted: [...sortedSet], note: `Comparing ${a[j]} against pivot ${pivotVal}` };
      if (a[j] < pivotVal) {
        i++;
        [a[i], a[j]] = [a[j], a[i]];
        yield { array: a.slice(), pivot: hi, swap: [i, j], section: [lo, hi], sorted: [...sortedSet], note: `Moving ${a[i]} into the smaller-than-pivot zone` };
      }
    }
    [a[i + 1], a[hi]] = [a[hi], a[i + 1]];
    yield { array: a.slice(), swap: [i + 1, hi], section: [lo, hi], sorted: [...sortedSet], note: `Placing pivot at its final position ${i + 1}` };
    sortedSet.add(i + 1);
    yield* sort(lo, i);
    yield* sort(i + 2, hi);
  }

  yield* sort(0, n - 1);
  yield { array: a.slice(), sorted: a.map((_, i) => i), note: "Array fully sorted" };
}

function* heapSortGen(arr) {
  const a = arr.slice();
  const n = a.length;
  const sorted = [];

  function* heapify(size, root) {
    let largest = root;
    const l = 2 * root + 1, r = 2 * root + 2;
    if (l < size) { yield { array: a.slice(), compare: [l, largest], section: [0, size - 1], sorted: [...sorted], note: `Comparing child ${l} with current largest` }; if (a[l] > a[largest]) largest = l; }
    if (r < size) { yield { array: a.slice(), compare: [r, largest], section: [0, size - 1], sorted: [...sorted], note: `Comparing child ${r} with current largest` }; if (a[r] > a[largest]) largest = r; }
    if (largest !== root) {
      [a[root], a[largest]] = [a[largest], a[root]];
      yield { array: a.slice(), swap: [root, largest], section: [0, size - 1], sorted: [...sorted], note: `Sifting larger value up the heap` };
      yield* heapify(size, largest);
    }
  }

  yield { array: a.slice(), note: "Building a max-heap from the array" };
  for (let i = Math.floor(n / 2) - 1; i >= 0; i--) yield* heapify(n, i);

  for (let end = n - 1; end > 0; end--) {
    [a[0], a[end]] = [a[end], a[0]];
    yield { array: a.slice(), swap: [0, end], sorted: [...sorted], note: `Moving heap max to position ${end}` };
    sorted.unshift(end);
    yield* heapify(end, 0);
  }
  sorted.unshift(0);
  yield { array: a.slice(), sorted: a.map((_, i) => i), note: "Array fully sorted" };
}

function* shellSortGen(arr) {
  const a = arr.slice();
  const n = a.length;
  let gap = Math.floor(n / 2);
  while (gap > 0) {
    yield { array: a.slice(), note: `Using gap size ${gap}` };
    for (let i = gap; i < n; i++) {
      const temp = a[i];
      let j = i;
      yield { array: a.slice(), compare: [j, j - gap], note: `Comparing positions ${j} and ${j - gap} (gap ${gap})` };
      while (j >= gap && a[j - gap] > temp) {
        a[j] = a[j - gap];
        yield { array: a.slice(), swap: [j, j - gap], note: `Shifting value forward by the gap` };
        j -= gap;
      }
      a[j] = temp;
      yield { array: a.slice(), note: `Placed ${temp} at position ${j}` };
    }
    gap = Math.floor(gap / 2);
  }
  yield { array: a.slice(), sorted: a.map((_, i) => i), note: "Array fully sorted" };
}

function* countingSortGen(arr) {
  const a = arr.slice();
  const n = a.length;
  const max = Math.max(...a), min = Math.min(...a);
  const range = max - min + 1;
  const count = new Array(range).fill(0);
  yield { array: a.slice(), note: `Building a frequency table across the value range (${min}–${max})` };
  for (let i = 0; i < n; i++) {
    count[a[i] - min]++;
    yield { array: a.slice(), compare: [i, i], note: `Tallying value ${a[i]}` };
  }
  for (let i = 1; i < range; i++) count[i] += count[i - 1];
  const output = new Array(n);
  for (let i = n - 1; i >= 0; i--) {
    output[count[a[i] - min] - 1] = a[i];
    count[a[i] - min]--;
    yield { array: output.map(v => v === undefined ? a[i] : v), write: count[a[i] - min], note: `Placing ${a[i]} using its prefix-sum position` };
  }
  yield { array: output.slice(), sorted: output.map((_, i) => i), note: "Array fully sorted" };
}

function* radixSortGen(arr) {
  let a = arr.slice();
  const n = a.length;
  const max = Math.max(...a);
  let exp = 1;
  yield { array: a.slice(), note: "Sorting digit by digit, starting from the ones place" };
  while (Math.floor(max / exp) > 0) {
    const output = new Array(n).fill(0);
    const count = new Array(10).fill(0);
    for (let i = 0; i < n; i++) {
      const digit = Math.floor(a[i] / exp) % 10;
      count[digit]++;
      yield { array: a.slice(), compare: [i, i], note: `Reading digit ${digit} of value ${a[i]} (place value ${exp})` };
    }
    for (let i = 1; i < 10; i++) count[i] += count[i - 1];
    for (let i = n - 1; i >= 0; i--) {
      const digit = Math.floor(a[i] / exp) % 10;
      output[count[digit] - 1] = a[i];
      count[digit]--;
    }
    a = output;
    yield { array: a.slice(), note: `Bucketed by place value ${exp}` };
    exp *= 10;
  }
  yield { array: a.slice(), sorted: a.map((_, i) => i), note: "Array fully sorted" };
}

function* bucketSortGen(arr) {
  const a = arr.slice();
  const n = a.length;
  const max = Math.max(...a), min = Math.min(...a);
  const bucketCount = Math.max(1, Math.floor(Math.sqrt(n)));
  const bucketSize = (max - min + 1) / bucketCount;
  const buckets = Array.from({ length: bucketCount }, () => []);
  yield { array: a.slice(), note: `Distributing values into ${bucketCount} buckets by range` };
  for (let i = 0; i < n; i++) {
    let idx = Math.floor((a[i] - min) / bucketSize);
    if (idx >= bucketCount) idx = bucketCount - 1;
    buckets[idx].push(a[i]);
    yield { array: a.slice(), compare: [i, i], note: `Placing ${a[i]} into bucket ${idx}` };
  }
  let pos = 0;
  const result = [];
  for (let b = 0; b < bucketCount; b++) {
    buckets[b].sort((x, y) => x - y);
    for (const v of buckets[b]) {
      result.push(v);
      yield { array: result.concat(a.slice(result.length)), write: pos, note: `Appending sorted bucket ${b} contents` };
      pos++;
    }
  }
  yield { array: result.slice(), sorted: result.map((_, i) => i), note: "Array fully sorted" };
}

function* timSortGen(arr) {
  const a = arr.slice();
  const n = a.length;
  const RUN = 32;

  function* insertionRun(lo, hi) {
    for (let i = lo + 1; i <= hi; i++) {
      const key = a[i];
      let j = i - 1;
      while (j >= lo && a[j] > key) {
        a[j + 1] = a[j];
        yield { array: a.slice(), compare: [j, j + 1], section: [lo, hi], note: `Insertion-sorting run [${lo}–${hi}]` };
        j--;
      }
      a[j + 1] = key;
    }
    yield { array: a.slice(), section: [lo, hi], note: `Run [${lo}–${hi}] is internally sorted` };
  }

  function* merge(lo, mid, hi) {
    const left = a.slice(lo, mid + 1);
    const right = a.slice(mid + 1, hi + 1);
    let i = 0, j = 0, k = lo;
    while (i < left.length && j < right.length) {
      yield { array: a.slice(), compare: [lo + i, mid + 1 + j], section: [lo, hi], note: `Merging runs — comparing ${left[i]} and ${right[j]}` };
      if (left[i] <= right[j]) a[k++] = left[i++];
      else a[k++] = right[j++];
      yield { array: a.slice(), write: k - 1, section: [lo, hi], note: `Writing merged value` };
    }
    while (i < left.length) { a[k++] = left[i++]; yield { array: a.slice(), write: k - 1, section: [lo, hi], note: "Copying remainder" }; }
    while (j < right.length) { a[k++] = right[j++]; yield { array: a.slice(), write: k - 1, section: [lo, hi], note: "Copying remainder" }; }
  }

  for (let i = 0; i < n; i += RUN) yield* insertionRun(i, Math.min(i + RUN - 1, n - 1));

  let size = RUN;
  while (size < n) {
    for (let lo = 0; lo < n; lo += 2 * size) {
      const mid = Math.min(lo + size - 1, n - 1);
      const hi = Math.min(lo + 2 * size - 1, n - 1);
      if (mid < hi) yield* merge(lo, mid, hi);
    }
    size *= 2;
  }
  yield { array: a.slice(), sorted: a.map((_, i) => i), note: "Array fully sorted" };
}

function* combSortGen(arr) {
  const a = arr.slice();
  const n = a.length;
  let gap = n;
  const shrink = 1.3;
  let sorted = false;
  while (!sorted) {
    gap = Math.floor(gap / shrink);
    if (gap <= 1) { gap = 1; sorted = true; }
    for (let i = 0; i + gap < n; i++) {
      yield { array: a.slice(), compare: [i, i + gap], note: `Comparing positions ${i} and ${i + gap} (gap ${gap})` };
      if (a[i] > a[i + gap]) {
        [a[i], a[i + gap]] = [a[i + gap], a[i]];
        sorted = false;
        yield { array: a.slice(), swap: [i, i + gap], note: "Swapping out-of-order pair" };
      }
    }
  }
  yield { array: a.slice(), sorted: a.map((_, i) => i), note: "Array fully sorted" };
}

function* cocktailSortGen(arr) {
  const a = arr.slice();
  let lo = 0, hi = a.length - 1;
  let swapped = true;
  while (swapped) {
    swapped = false;
    for (let i = lo; i < hi; i++) {
      yield { array: a.slice(), compare: [i, i + 1], note: `Forward pass: comparing ${i} and ${i + 1}` };
      if (a[i] > a[i + 1]) { [a[i], a[i + 1]] = [a[i + 1], a[i]]; swapped = true; yield { array: a.slice(), swap: [i, i + 1], note: "Swapping" }; }
    }
    hi--;
    if (!swapped) break;
    swapped = false;
    for (let i = hi; i > lo; i--) {
      yield { array: a.slice(), compare: [i - 1, i], note: `Backward pass: comparing ${i - 1} and ${i}` };
      if (a[i - 1] > a[i]) { [a[i - 1], a[i]] = [a[i], a[i - 1]]; swapped = true; yield { array: a.slice(), swap: [i - 1, i], note: "Swapping" }; }
    }
    lo++;
  }
  yield { array: a.slice(), sorted: a.map((_, i) => i), note: "Array fully sorted" };
}

function* gnomeSortGen(arr) {
  const a = arr.slice();
  const n = a.length;
  let i = 0;
  while (i < n) {
    if (i === 0) { i++; continue; }
    yield { array: a.slice(), compare: [i - 1, i], note: `Comparing positions ${i - 1} and ${i}` };
    if (a[i - 1] <= a[i]) { i++; }
    else { [a[i - 1], a[i]] = [a[i], a[i - 1]]; yield { array: a.slice(), swap: [i - 1, i], note: "Swapping back like a garden gnome shuffling pots" }; i--; }
  }
  yield { array: a.slice(), sorted: a.map((_, i) => i), note: "Array fully sorted" };
}

function* pancakeSortGen(arr) {
  const a = arr.slice();
  function flip(end) {
    let lo = 0;
    while (lo < end) { [a[lo], a[end]] = [a[end], a[lo]]; lo++; end--; }
  }
  for (let curSize = a.length; curSize > 1; curSize--) {
    let maxIdx = 0;
    for (let i = 1; i < curSize; i++) {
      yield { array: a.slice(), compare: [i, maxIdx], section: [0, curSize - 1], note: `Finding the largest value in the unsorted section` };
      if (a[i] > a[maxIdx]) maxIdx = i;
    }
    if (maxIdx !== curSize - 1) {
      flip(maxIdx);
      yield { array: a.slice(), section: [0, curSize - 1], note: `Flipping prefix to bring max to the front` };
      flip(curSize - 1);
      yield { array: a.slice(), section: [0, curSize - 1], note: `Flipping again to move max to its final position` };
    }
  }
  yield { array: a.slice(), sorted: a.map((_, i) => i), note: "Array fully sorted" };
}

function* cycleSortGen(arr) {
  const a = arr.slice();
  const n = a.length;
  const sorted = [];
  for (let cycleStart = 0; cycleStart < n - 1; cycleStart++) {
    let item = a[cycleStart];
    let pos = cycleStart;
    for (let i = cycleStart + 1; i < n; i++) {
      yield { array: a.slice(), compare: [i, cycleStart], sorted: [...sorted], note: `Counting how many values are smaller than ${item}` };
      if (a[i] < item) pos++;
    }
    if (pos === cycleStart) { sorted.push(cycleStart); continue; }
    while (item === a[pos]) pos++;
    if (pos !== cycleStart) { [a[pos], item] = [item, a[pos]]; yield { array: a.slice(), swap: [pos, cycleStart], sorted: [...sorted], note: `Placing value into its correct cycle position` }; }
    while (pos !== cycleStart) {
      pos = cycleStart;
      for (let i = cycleStart + 1; i < n; i++) { if (a[i] < item) pos++; }
      while (item === a[pos]) pos++;
      if (item !== a[pos]) { [a[pos], item] = [item, a[pos]]; yield { array: a.slice(), swap: [pos], sorted: [...sorted], note: `Continuing the cycle rotation` }; }
    }
    sorted.push(cycleStart);
  }
  yield { array: a.slice(), sorted: a.map((_, i) => i), note: "Array fully sorted" };
}

function* bitonicSortGen(arr) {
  let a = arr.slice();
  const n0 = a.length;
  let n = 1; while (n < n0) n *= 2;
  for (let i = n0; i < n; i++) a.push(Infinity);

  function* compareSwap(i, j, dir) {
    yield { array: a.slice().map(v => v === Infinity ? null : v), compare: [i, j], note: `Comparing positions ${i} and ${j}` };
    if ((dir === 1 && a[i] > a[j]) || (dir === 0 && a[i] < a[j])) {
      [a[i], a[j]] = [a[j], a[i]];
      yield { array: a.slice().map(v => v === Infinity ? null : v), swap: [i, j], note: "Swapping to satisfy bitonic order" };
    }
  }
  function* bitonicMerge(lo, cnt, dir) {
    if (cnt > 1) {
      const k = Math.floor(cnt / 2);
      for (let i = lo; i < lo + k; i++) yield* compareSwap(i, i + k, dir);
      yield* bitonicMerge(lo, k, dir);
      yield* bitonicMerge(lo + k, k, dir);
    }
  }
  function* bitonicSortRec(lo, cnt, dir) {
    if (cnt > 1) {
      const k = Math.floor(cnt / 2);
      yield* bitonicSortRec(lo, k, 1);
      yield* bitonicSortRec(lo + k, k, 0);
      yield* bitonicMerge(lo, cnt, dir);
    }
  }
  yield* bitonicSortRec(0, n, 1);
  const finalArr = a.filter(v => v !== Infinity);
  yield { array: finalArr, sorted: finalArr.map((_, i) => i), note: "Array fully sorted" };
}

function* introSortGen(arr) {
  const a = arr.slice();
  const n = a.length;
  const sortedSet = new Set();
  const THRESHOLD = 16;

  function* insertion(lo, hi) {
    for (let i = lo + 1; i <= hi; i++) {
      const key = a[i];
      let j = i - 1;
      while (j >= lo && a[j] > key) {
        a[j + 1] = a[j];
        yield { array: a.slice(), compare: [j, j + 1], section: [lo, hi], note: `Small partition — insertion sort` };
        j--;
      }
      a[j + 1] = key;
    }
  }

  function* sort(lo, hi) {
    if (lo >= hi) { if (lo === hi) sortedSet.add(lo); return; }
    if (hi - lo + 1 <= THRESHOLD) { yield* insertion(lo, hi); for (let k = lo; k <= hi; k++) sortedSet.add(k); return; }
    const pivotVal = a[hi];
    yield { array: a.slice(), pivot: hi, section: [lo, hi], sorted: [...sortedSet], note: `Partition large enough — using quicksort, pivot ${pivotVal}` };
    let i = lo - 1;
    for (let j = lo; j < hi; j++) {
      yield { array: a.slice(), pivot: hi, compare: [j, hi], section: [lo, hi], sorted: [...sortedSet], note: `Comparing ${a[j]} against pivot` };
      if (a[j] < pivotVal) { i++; [a[i], a[j]] = [a[j], a[i]]; yield { array: a.slice(), pivot: hi, swap: [i, j], section: [lo, hi], sorted: [...sortedSet], note: "Swapping into place" }; }
    }
    [a[i + 1], a[hi]] = [a[hi], a[i + 1]];
    yield { array: a.slice(), swap: [i + 1, hi], sorted: [...sortedSet], note: `Pivot settled at ${i + 1}` };
    sortedSet.add(i + 1);
    yield* sort(lo, i);
    yield* sort(i + 2, hi);
  }
  yield* sort(0, n - 1);
  yield { array: a.slice(), sorted: a.map((_, i) => i), note: "Array fully sorted" };
}

function* bogoSortGen(arr) {
  let a = arr.slice();
  function isSorted(x) { for (let i = 1; i < x.length; i++) if (x[i - 1] > x[i]) return false; return true; }
  function shuffle(x) { for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } }
  let attempts = 0;
  const MAX_ATTEMPTS = 2000;
  while (!isSorted(a) && attempts < MAX_ATTEMPTS) {
    shuffle(a);
    attempts++;
    yield { array: a.slice(), note: `Random shuffle attempt #${attempts} — pure luck-based sorting` };
  }
  yield { array: a.slice(), sorted: isSorted(a) ? a.map((_, i) => i) : [], note: isSorted(a) ? "Array fully sorted (by luck!)" : "Gave up after many attempts — try a smaller array" };
}

const ALGORITHMS = {
  bubble: {
    name: "Bubble Sort", gen: bubbleSortGen,
    desc: "Repeatedly steps through the array, comparing adjacent elements and swapping them if they're in the wrong order. Each pass bubbles the largest remaining value to its correct position at the end.",
    complexity: { best: ["O(n)", "O(1)"], avg: ["O(n²)", "O(1)"], worst: ["O(n²)", "O(1)"] },
    stable: true, maxRecommended: 200,
    applications: "Teaching tool for comparison-based sorting; rarely used in production due to poor performance on large datasets.",
  },
  selection: {
    name: "Selection Sort", gen: selectionSortGen,
    desc: "Divides the array into a sorted and unsorted region, repeatedly selecting the smallest element from the unsorted region and moving it to the end of the sorted region.",
    complexity: { best: ["O(n²)", "O(1)"], avg: ["O(n²)", "O(1)"], worst: ["O(n²)", "O(1)"] },
    stable: false, maxRecommended: 200,
    applications: "Useful when memory writes are costly, since it performs at most n swaps.",
  },
  insertion: {
    name: "Insertion Sort", gen: insertionSortGen,
    desc: "Builds a sorted array one item at a time by taking each new element and inserting it into its correct position within the already-sorted portion.",
    complexity: { best: ["O(n)", "O(1)"], avg: ["O(n²)", "O(1)"], worst: ["O(n²)", "O(1)"] },
    stable: true, maxRecommended: 300,
    applications: "Efficient for small or nearly-sorted datasets; used as the base case in hybrid algorithms like TimSort and IntroSort.",
  },
  merge: {
    name: "Merge Sort", gen: mergeSortGen,
    desc: "A divide-and-conquer algorithm that splits the array in half recursively, sorts each half, and merges the sorted halves back together.",
    complexity: { best: ["O(n log n)", "O(n)"], avg: ["O(n log n)", "O(n)"], worst: ["O(n log n)", "O(n)"] },
    stable: true, maxRecommended: 500,
    applications: "External sorting, stable sorting needs, and as the backbone of many language standard library sorts.",
  },
  quick: {
    name: "Quick Sort", gen: quickSortGen,
    desc: "Picks a pivot element and partitions the array so smaller elements go left and larger ones go right, then recursively sorts each partition.",
    complexity: { best: ["O(n log n)", "O(log n)"], avg: ["O(n log n)", "O(log n)"], worst: ["O(n²)", "O(log n)"] },
    stable: false, maxRecommended: 500,
    applications: "General-purpose in-memory sorting; used in many standard library implementations for primitive arrays.",
  },
  heap: {
    name: "Heap Sort", gen: heapSortGen,
    desc: "Builds a max-heap from the array, then repeatedly extracts the maximum element and rebuilds the heap until the array is sorted.",
    complexity: { best: ["O(n log n)", "O(1)"], avg: ["O(n log n)", "O(1)"], worst: ["O(n log n)", "O(1)"] },
    stable: false, maxRecommended: 500,
    applications: "Priority queues and situations needing guaranteed O(n log n) performance with constant extra space.",
  },
  shell: {
    name: "Shell Sort", gen: shellSortGen,
    desc: "An extension of insertion sort that compares elements far apart first, gradually reducing the gap, allowing values to move long distances early on.",
    complexity: { best: ["O(n log n)", "O(1)"], avg: ["O(n^1.3)", "O(1)"], worst: ["O(n²)", "O(1)"] },
    stable: false, maxRecommended: 500,
    applications: "Embedded systems and situations needing a simple, low-memory algorithm better than insertion sort.",
  },
  counting: {
    name: "Counting Sort", gen: countingSortGen,
    desc: "Counts the occurrences of each distinct value, then uses those counts to place elements directly into their sorted positions. Works only on integers within a known range.",
    complexity: { best: ["O(n + k)", "O(k)"], avg: ["O(n + k)", "O(k)"], worst: ["O(n + k)", "O(k)"] },
    stable: true, maxRecommended: 500,
    applications: "Sorting integers with a small known range, such as grades or ages; a building block for radix sort.",
  },
  radix: {
    name: "Radix Sort", gen: radixSortGen,
    desc: "Sorts integers digit by digit, from least significant to most significant, using a stable sort (like counting sort) at each digit position.",
    complexity: { best: ["O(nk)", "O(n + k)"], avg: ["O(nk)", "O(n + k)"], worst: ["O(nk)", "O(n + k)"] },
    stable: true, maxRecommended: 500,
    applications: "Sorting large lists of integers or fixed-length strings, such as postal codes.",
  },
  bucket: {
    name: "Bucket Sort", gen: bucketSortGen,
    desc: "Distributes elements into a number of buckets based on value range, sorts each bucket individually, then concatenates the results.",
    complexity: { best: ["O(n + k)", "O(n + k)"], avg: ["O(n + k)", "O(n + k)"], worst: ["O(n²)", "O(n + k)"] },
    stable: true, maxRecommended: 500,
    applications: "Uniformly distributed numeric data, such as floating-point values in a known range.",
  },
  tim: {
    name: "Tim Sort", gen: timSortGen,
    desc: "A hybrid of merge sort and insertion sort: splits the array into small runs, sorts each with insertion sort, then merges runs using merge sort's technique.",
    complexity: { best: ["O(n)", "O(n)"], avg: ["O(n log n)", "O(n)"], worst: ["O(n log n)", "O(n)"] },
    stable: true, maxRecommended: 400,
    applications: "Python's built-in sort() and Java's Arrays.sort() for objects — optimized for real-world, partially-ordered data.",
  },
  comb: {
    name: "Comb Sort", gen: combSortGen,
    desc: "An improvement on bubble sort that compares elements separated by a shrinking gap, eliminating small values stuck near the end faster than adjacent-only comparisons would.",
    complexity: { best: ["O(n log n)", "O(1)"], avg: ["O(n²/2^p)", "O(1)"], worst: ["O(n²)", "O(1)"] },
    stable: false, maxRecommended: 300,
    applications: "Rarely used in production, but demonstrates how gap-based comparison improves on bubble sort.",
  },
  cocktail: {
    name: "Cocktail Sort", gen: cocktailSortGen,
    desc: "A bidirectional variant of bubble sort that alternates passes left-to-right and right-to-left, moving both large and small outliers toward their ends each round.",
    complexity: { best: ["O(n)", "O(1)"], avg: ["O(n²)", "O(1)"], worst: ["O(n²)", "O(1)"] },
    stable: true, maxRecommended: 200,
    applications: "Educational; useful when the array tends to have small elements near the end.",
  },
  gnome: {
    name: "Gnome Sort", gen: gnomeSortGen,
    desc: "Similar to insertion sort, but uses a single position pointer that moves forward when elements are in order and backward to fix swaps, with no inner loop.",
    complexity: { best: ["O(n)", "O(1)"], avg: ["O(n²)", "O(1)"], worst: ["O(n²)", "O(1)"] },
    stable: true, maxRecommended: 200,
    applications: "Educational simplicity; conceptually one of the easiest sorts to implement correctly.",
  },
  pancake: {
    name: "Pancake Sort", gen: pancakeSortGen,
    desc: "Sorts by repeatedly flipping prefixes of the array, like flipping a stack of pancakes, to move the largest unsorted element to its correct position.",
    complexity: { best: ["O(n)", "O(1)"], avg: ["O(n²)", "O(1)"], worst: ["O(n²)", "O(1)"] },
    stable: false, maxRecommended: 200,
    applications: "A classic algorithmic puzzle; models problems where only a 'flip' operation is available.",
  },
  cycle: {
    name: "Cycle Sort", gen: cycleSortGen,
    desc: "Minimizes the number of writes by computing exactly where each element should go, performing the theoretical minimum number of memory writes for in-place sorting.",
    complexity: { best: ["O(n²)", "O(1)"], avg: ["O(n²)", "O(1)"], worst: ["O(n²)", "O(1)"] },
    stable: false, maxRecommended: 200,
    applications: "Situations where write operations are far more expensive than reads, like flash memory or EEPROM.",
  },
  bitonic: {
    name: "Bitonic Sort", gen: bitonicSortGen,
    desc: "A parallel sorting network that builds bitonic sequences (rise then fall) and merges them — its fixed comparison pattern makes it well suited to hardware and GPU implementation.",
    complexity: { best: ["O(log² n)", "O(n log² n)"], avg: ["O(log² n)", "O(n log² n)"], worst: ["O(log² n)", "O(n log² n)"] },
    stable: false, maxRecommended: 128,
    applications: "GPU and parallel hardware sorting networks where a fixed, data-independent comparison sequence is valuable.",
  },
  bogo: {
    name: "Bogo Sort", gen: bogoSortGen,
    desc: "Randomly shuffles the array and checks if it happens to be sorted, repeating until it gets lucky. Included purely for educational and comedic value.",
    complexity: { best: ["O(n)", "O(1)"], avg: ["O(n·n!)", "O(1)"], worst: ["O(∞)", "O(1)"] },
    stable: false, maxRecommended: 8,
    applications: "None — a cautionary example of an inefficient algorithm, useful for teaching why complexity analysis matters.",
  },
  intro: {
    name: "Intro Sort", gen: introSortGen,
    desc: "A hybrid algorithm that starts with quicksort for speed, but falls back to insertion sort on small partitions to avoid quicksort's overhead at small sizes.",
    complexity: { best: ["O(n log n)", "O(log n)"], avg: ["O(n log n)", "O(log n)"], worst: ["O(n log n)", "O(log n)"] },
    stable: false, maxRecommended: 500,
    applications: "C++'s std::sort and .NET's Array.Sort — production-grade general-purpose sorting.",
  },
};

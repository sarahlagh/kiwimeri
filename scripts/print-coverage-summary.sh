#!/bin/bash

node -e "
const c = require('./coverage/coverage-final.json');
const totals = Object.values(c).reduce((a, f) => {
for (const [key, count] of Object.entries(f.s)) {
    a.statements.total++;
    if (count > 0) a.statements.covered++;
}
for (const [key, count] of Object.entries(f.f)) {
    a.functions.total++;
    if (count > 0) a.functions.covered++;
}
for (const count of Object.values(f.b)) {
    for (const n of count) {
    a.branches.total++;
    if (n > 0) a.branches.covered++;
    }
}
return a;
}, {
statements: { covered: 0, total: 0 },
functions: { covered: 0, total: 0 },
branches: { covered: 0, total: 0 }
});

const pct = x => x.total
? (100 * x.covered / x.total).toFixed(2) + '%'
: 'N/A';

const lines = [
'| Metric | Coverage | Covered / Total |',
'|---|---:|---:|',
...Object.entries(totals).map(([name, x]) =>
    '| ' + name + ' | ' + pct(x) +
    ' | ' + x.covered + ' / ' + x.total + ' |'
)
];

console.log('## Combined test coverage\\n\\n' + lines.join('\\n') + '\\n')
"
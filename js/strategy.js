const STRATEGY = {
  hard: {
    "17+": "Stand",
    "16 vs 2–6": "Stand",
    "16 vs 7–A": "Hit",
    "15 vs 2–6": "Stand",
    "15 vs 7–A": "Hit",
    "12 vs 4–6": "Stand",
    "12 vs others": "Hit",
    "11": "Double",
    "10 vs 2–9": "Double",
    "9 vs 3–6": "Double"
  },
  soft: {
    "A,9": "Stand",
    "A,8": "Stand",
    "A,7 vs 3–6": "Double",
    "A,6 vs 3–6": "Double",
    "A,5/4 vs 4–6": "Double"
  },
  pairs: {
    "A,A": "Split",
    "8,8": "Split",
    "10,10": "Stand",
    "9,9 vs 2–6,8,9": "Split",
    "5,5": "Double"
  },
  deviations: [
    { hand: "16 vs 10", base: "Hit", tc: 3, dev: "Stand" },
    { hand: "15 vs 10", base: "Hit", tc: 4, dev: "Stand" },
    { hand: "12 vs 3", base: "Hit", tc: 2, dev: "Stand" }
  ]
};

function renderStrategy() {
  const el = document.getElementById("strategyContent");
  el.innerHTML = "";

  Object.entries(STRATEGY).forEach(([type, data])=>{
    const h = document.createElement("h3");
    h.innerText = type.toUpperCase();
    el.appendChild(h);

    if(Array.isArray(data)){
      const table = document.createElement("table");
      const trHead = document.createElement("tr");
      trHead.innerHTML = "<th>Hand</th><th>Base</th><th>Deviation</th><th>TC</th>";
      table.appendChild(trHead);
      data.forEach(d=>{
        const tr = document.createElement("tr");
        tr.className="deviation";
        tr.innerHTML=`<td>${d.hand}</td><td>${d.base}</td><td>${d.dev}</td><td>${d.tc}</td>`;
        table.appendChild(tr);
      });
      el.appendChild(table);
    } else {
      const table = document.createElement("table");
      const trHead = document.createElement("tr");
      trHead.innerHTML = "<th>Hand</th><th>Action</th>";
      table.appendChild(trHead);
      Object.entries(data).forEach(([hand,act])=>{
        const tr = document.createElement("tr");
        tr.innerHTML=`<td>${hand}</td><td>${act}</td>`;
        table.appendChild(tr);
      });
      el.appendChild(table);
    }
  });
}

renderStrategy();

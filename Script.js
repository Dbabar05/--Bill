document.addEventListener("DOMContentLoaded", () => {
  const tbody = document.querySelector("#billTable tbody");
  const MIN_ROWS = 5;

  const buildRowHTML = () => `
    <tr>
      <td><input type="number" class="small-input noBox"/></td>
      <td><input type="number" class="small-input oneBoxWeight" /></td>
      <td><input type="number" class="large-input totalWeight" readonly /></td>
      <td><input type="number" class="small-input rate"/></td>
      <td><input type="number" class="large-input amount" readonly /></td>
    </tr>
  `;

  function ensureMinRows() {
    const current = tbody.querySelectorAll("tr").length;
    for (let i = current; i < MIN_ROWS; i++) {
      tbody.insertAdjacentHTML("beforeend", buildRowHTML());
    }
  }

  document.getElementById("addRow").addEventListener("click", () => {
    tbody.insertAdjacentHTML("beforeend", buildRowHTML());
    updateTotals();
  });

  document.addEventListener("input", (e) => {
    if (
      e.target.classList.contains("noBox") ||
      e.target.classList.contains("oneBoxWeight") ||
      e.target.classList.contains("rate") ||
      ["commQty","commRate","ppQty","ppRate","advance"].includes(e.target.id)
    ) {
      updateTotals();
    }
  });

  document.getElementById("printBtn").addEventListener("click", () => window.print());

function cloneForPDF(element) {
  const clone = element.cloneNode(true);

  // Replace all inputs with their values
  clone.querySelectorAll("input").forEach(input => {
    const span = document.createElement("span");

    // ✅ hide 0 and 0.00
    let val = input.value?.trim();
    if (val === "0" || val === "0.00" || val === "0.0") {
      val = "";  // show blank instead of 0
    }

    span.textContent = val || ""; 
    span.style.display = "inline-block";
    span.style.minWidth = (input.offsetWidth || 40) + "px"; // keep layout
    input.replaceWith(span);
  });

  // ✅ Remove Add Row, Print, Save buttons from PDF version
  clone.querySelectorAll("button, .no-pdf").forEach(btn => btn.remove());

  // ✅ Replace text "0" / "0.00" with blank in totals, cells, etc.
  clone.querySelectorAll("span, td, th, div").forEach(el => {
    const txt = el.textContent.trim();
    if (txt === "0" || txt === "0.00" || txt === "0.0") {
      el.textContent = "";
    }
  });

  return clone;
}


  document.getElementById("saveBtn").addEventListener("click", () => {
    updateTotals();
    const element = document.querySelector(".bill-container");
    const clone = cloneForPDF(element);

    let name = document.getElementById("custName")?.value.trim() || "NoName";
    let date = document.getElementById("billDate")?.value.trim() || new Date().toISOString().split("T")[0];

    name = name.replace(/\s+/g, "_");
    date = date.replace(/\//g, "-").replace(/\\/g, "-");

    const opt = {
      margin: [10, 10, 20, 10],
      filename: `${name}_${date}.pdf`,
      image: { type: 'jpeg', quality: 1.0 },
      html2canvas: { scale: 2.5, useCORS: true, scrollY: 0, logging: false },
      jsPDF: { unit: 'mm', format: 'a3', orientation: 'portrait' },
      pagebreak: { mode: ['css', 'legacy'] , avoid: 'tr'}
    };

    html2pdf().from(clone).set(opt).save();
  });

  ensureMinRows();
  updateTotals();
});

function toFixed2(n) {
  return (parseFloat(n) || 0).toFixed(2);
}

function updateTotals() {
  let subTotal = 0, totalBoxes = 0;

  document.querySelectorAll("#billTable tbody tr").forEach((row) => {
    const noBox = parseFloat(row.querySelector(".noBox")?.value) || 0;
    const oneBoxWeight = parseFloat(row.querySelector(".oneBoxWeight")?.value) || 0;
    const rate = parseFloat(row.querySelector(".rate")?.value) || 0;

    const totalWeight = noBox * oneBoxWeight;
    const amount = totalWeight * rate;

    row.querySelector(".totalWeight").value = toFixed2(totalWeight);
    row.querySelector(".amount").value = toFixed2(amount);

    totalBoxes += noBox;
    subTotal += amount;
  });

  // update subtotal
  document.getElementById("subTotal").innerText = toFixed2(subTotal);
  document.getElementById("totalBoxes").innerText = totalBoxes;

  // commissions

  const commRate = parseFloat(document.getElementById("commRate").value) || 0;
  const commTotal = totalBoxes * commRate;
  document.getElementById("commTotal").value = toFixed2(commTotal);
  document.getElementById("commQty").innerText = totalBoxes;

  // PP Charges

  const ppRate = parseFloat(document.getElementById("ppRate").value) || 0;
  const ppTotal = totalBoxes * ppRate;
  document.getElementById("ppTotal").value = toFixed2(ppTotal);
  document.getElementById("ppQty").innerText = totalBoxes; 


  // Advance
  const advance = parseFloat(document.getElementById("advance").value) || 0;

  // Final balance
  const netBalance = subTotal - commTotal - ppTotal - advance;
  document.getElementById("netBalance").innerText = toFixed2(netBalance);
}


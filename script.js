
function updateGapTotals(gap) {
    const fromId = gap.dataset.fromId;

    const fromCard = document.querySelector(`.txn-card[data-from-id="${fromId}"]`);

    const credit = Number(fromCard.dataset.amount) || 0;

    let debit = 0;
    gap.querySelectorAll(".txn-card").forEach(card => {
        debit += Number(card.dataset.amount) || 0;
    });

    document.getElementById("debitTotal").innerHTML = debit;
    document.getElementById("creditTotal").innerHTML = credit;

    return { debit, credit };
}

function validateGap(gap) {
    const { debit, credit } = updateGapTotals(gap);

    if (debit === 0 && credit === 0) return false;


    gap.classList.remove("matched", "unmatched");

    if (debit === credit && debit !== 0) {
        gap.classList.add("matched");
        return true;
    } else {
        gap.classList.add("unmatched");
        return false;
    }
}


function displayTransaction() {

    const fromCmp     = JSON.parse(localStorage.getItem("fromCmp")) || [];
    const toCmp       = JSON.parse(localStorage.getItem("toCmp")) || [];
    const reconciled  = JSON.parse(localStorage.getItem("reconciledTxns")) || [];
    const excluded    = JSON.parse(localStorage.getItem("excludedTxns")) || [];

    const fromCmpList = document.getElementById("fromCmp");
    const gapList     = document.getElementById("gap");
    const toCmpList   = document.getElementById("toCmp");

    fromCmpList.innerHTML = "";
    gapList.innerHTML     = "";
    toCmpList.innerHTML   = "";

    const isHidden = (type, id) =>
        reconciled.some(r => r.type === type && r.transactionId == id) ||
        excluded.some(e   => e.type === type && e.transactionId == id);

   
    fromCmp.forEach(txn => {

        if (isHidden("from", txn.transactionId)) return;

        
        const fromWrap = document.createElement("div");
        fromWrap.className = "d-flex align-items-start gap-2 mb-3";

        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.className = "from-check";
        checkbox.value = txn.transactionId;

        const fromCard = document.createElement("div");
        fromCard.className = "txn-card px-4 w-100";
        fromCard.dataset.fromId = txn.transactionId;
        fromCard.dataset.amount = txn.amount;

        fromCard.innerHTML = `
            <div>${txn.transactionType} : ${txn.date}</div>
            <div>$${txn.amount}</div>
        `;

        fromWrap.appendChild(checkbox);
        fromWrap.appendChild(fromCard);
        fromCmpList.appendChild(fromWrap);


        const gap = document.createElement("div");
        gap.className = "txn-gap mb-3 p-2";
        gap.dataset.fromId = txn.transactionId;

        gapList.appendChild(gap);

        
        Sortable.create(gap, {
            group: "txn",
            animation: 150,
            sort: true,

            onAdd:    e => validateGap(e.to),
            onUpdate: e => validateGap(e.to),
            onRemove: e => validateGap(e.from)
        });
    });

    
    toCmp.forEach(txn => {

        if (isHidden("to", txn.transactionId)) return;

        const toWrap = document.createElement("div");
        toWrap.className = "d-flex align-items-start gap-2 mb-3";

        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.className = "to-check";
        checkbox.value = txn.transactionId;

        const toCard = document.createElement("div");
        toCard.className = "txn-card px-4 w-100";
        toCard.dataset.toId = txn.transactionId;
        toCard.dataset.amount = txn.amount;

        toCard.innerHTML = `
            <div>${txn.transactionType} : ${txn.date}</div>
            <div>$${txn.amount}</div>
        `;

        toWrap.appendChild(checkbox);
        toWrap.appendChild(toCard);
        toCmpList.appendChild(toWrap);
    });

    Sortable.create(toCmpList, {
        group: "txn",
        animation: 150,
        sort: false
    });
}



function getTransaction(){
    const token = localStorage.getItem("token");
   
    const xhr = new XMLHttpRequest();
    xhr.open("GET", "http://trainingsampleapi.satva.solutions/api/Reconciliation/GetTransaction", true);

    xhr.setRequestHeader("Content-Type", "application/json");
    xhr.setRequestHeader("Authorization", "Bearer " + token);

    xhr.onreadystatechange = function () {
        if (xhr.readyState === 4) {
            if (xhr.status === 200) {
                console.log("Success");
    
                const res = JSON.parse(xhr.responseText);
                console.log(res.fromCompanyTransaction);
                console.log(res.toCompanyTransaction);
                
                localStorage.setItem("fromCmp",JSON.stringify(res.fromCompanyTransaction));
                localStorage.setItem("toCmp",JSON.stringify(res.toCompanyTransaction));

                window.location.replace("transaction.html");
            } else {
                console.log("Login Failed:", xhr.status);
            }
        }
    };
    xhr.send();
}


function Login(){

    document.getElementById("login").addEventListener("click", function (e) {
        e.preventDefault();
        document.querySelectorAll(".tab-link").forEach(link => {
            link.addEventListener("click", function () {
              document.getElementById("pageLoader").classList.remove("d-none");
            });
          });          
    
        const email = document.getElementById("email").value;
        const password = document.getElementById("pass").value;
    

        const xhr = new XMLHttpRequest();
        xhr.open("POST", "http://trainingsampleapi.satva.solutions/api/auth/login", true);

        xhr.setRequestHeader("Content-Type", "application/json");

        xhr.onreadystatechange = function () {
            if (xhr.readyState === 4) {
                if (xhr.status === 200) {
                    console.log("Login Success");

                    const res = JSON.parse(xhr.responseText);
                    console.log(res);

                    localStorage.setItem("token", res.token);
                } else {
                    console.log("Login Failed:", xhr.status);
                    alert("Password is wrong");
                }
            }
        };

        const data = JSON.stringify({
            Email: email,
            Password: password
        });

        xhr.send(data);
        getTransaction();
    });
}

function LogOut(){

    document.getElementById("logoutBtn").addEventListener("click", function() {
        console.log("out")
        localStorage.clear();
        window.location.replace("index.html");
    });
}

function Reconciliations() {

    document.getElementById("reconciledBtn").addEventListener("click", function () {

        let reconciledToAdd = [];
        let wrong = false;

        
        document.querySelectorAll(".txn-gap").forEach(gap => {

            const toCards = gap.querySelectorAll(".txn-card");
            if (!toCards.length) return; 

            const isValid = validateGap(gap); 

            if (!isValid) {
                wrong = true;
                return;
            }

            const fromId = gap.dataset.fromId;

           
            reconciledToAdd.push({
                type: "from",
                transactionId: fromId
            });

          
            toCards.forEach(card => {
                reconciledToAdd.push({
                    type: "to",
                    transactionId: card.dataset.toId
                });
            });
        });

        if (wrong || reconciledToAdd.length === 0) {
            alert("Debit & Credit must match before reconciliation");
            return;
        }

        
        let existing = JSON.parse(localStorage.getItem("reconciledTxns")) || [];

        reconciledToAdd.forEach(item => {
            const exists = existing.some(e =>
                e.type === item.type &&
                e.transactionId === item.transactionId
            );

            if (!exists) {
                existing.push(item);
            }
        });

        localStorage.setItem("reconciledTxns", JSON.stringify(existing));

        alert("Reconciliation successful");

        location.reload();
    });
}



function renderPairs() {

    const fromData = JSON.parse(localStorage.getItem("fromCmp")) || [];
    const toData   = JSON.parse(localStorage.getItem("toCmp")) || [];
    const reconciledTxns = JSON.parse(localStorage.getItem("reconciledTxns")) || [];

    const fromDiv = document.getElementById("fromCmp");
    const toDiv   = document.getElementById("toCmp");

    fromDiv.innerHTML = "";
    toDiv.innerHTML   = "";

   
    reconciledTxns
        .filter(txn => txn.type === "from")
        .forEach(txn => {

            const fromTxn = fromData.find(f => f.transactionId.toString() === txn.transactionId);
            if (!fromTxn) return;

            const wrapper = document.createElement("div");
            wrapper.className = "d-flex align-items-center gap-2 mb-2 checkboxs";

           
            const checkbox = document.createElement("input");
            checkbox.type = "checkbox";
            checkbox.className = "form-check-input me-2";
            checkbox.dataset.type = "from";
            checkbox.dataset.transactionId = txn.transactionId;

            wrapper.appendChild(checkbox);

         
            const card = document.createElement("div");
            card.className = "txn-card px-4 w-100";
            card.innerHTML = `
                ${fromTxn.transactionType} 
                ${fromTxn.date} 
                $${fromTxn.amount}
            `;
            wrapper.appendChild(card);

            fromDiv.appendChild(wrapper);
        });

   
    reconciledTxns
        .filter(txn => txn.type === "to")
        .forEach(txn => {

            const toTxn = toData.find(t => t.transactionId.toString() === txn.transactionId);
            if (!toTxn) return;

            // const wrapper = document.createElement("div");
            // wrapper.className = "d-flex align-items-center gap-2 mb-2 checkboxs";

            
            // const checkbox = document.createElement("input");
            // checkbox.type = "checkbox";
            // checkbox.className = "form-check-input me-2";
            // checkbox.dataset.type = "to";
            // checkbox.dataset.transactionId = txn.transactionId;

            // wrapper.appendChild(checkbox);

           
            const card = document.createElement("div");
            card.className = "txn-card px-4 w-100";
            card.innerHTML = `
                ${toTxn.transactionType} 
                ${toTxn.date} 
                $${toTxn.amount}
            `;
            // wrapper.appendChild(card);

            toDiv.appendChild(card);
        });
}



function deletePairs() {
    document.getElementById("unconciledBtn").addEventListener("click", function () {


        const checked = document.querySelectorAll(".checkboxs input:checked");
    
        if (!checked.length) {
            alert("Please select at least one reconciled pair");
            return;
        }
    
        let reconciled = JSON.parse(localStorage.getItem("reconciledTxns")) || [];
        let excluded = JSON.parse(localStorage.getItem("excludedTxns")) || [];

    
        checked.forEach(cb => {
            const fromId = cb.dataset.fromId;
    
            const pair = reconciled.find(r => r.fromId === fromId);
            if (!pair) return;

            reconciled = reconciled.filter(r => r.fromId !== fromId);
            excluded.push(pair);
            
            const row = cb.closest(".d-flex");
            if (row) row.remove();
    
            document.querySelectorAll(".txn-card[data-to-id]").forEach(card => {
                card.remove();
            });
        });
    
      
        localStorage.setItem("reconciledTxns", JSON.stringify(reconciled));
        // localStorage.setItem("excludedTxns", JSON.stringify(excluded)) 
    
        alert("Selected pairs moved to Unreconciled");
        location.reload(); 
    });
        
}


function renderExcluded() {

    const fromData = JSON.parse(localStorage.getItem("fromCmp")) || [];
    const toData   = JSON.parse(localStorage.getItem("toCmp")) || [];
    const excluded = JSON.parse(localStorage.getItem("excludedTxns")) || [];

    const fromDiv = document.getElementById("fromCmp");
    const gapDiv  = document.getElementById("gap");
    const toDiv   = document.getElementById("toCmp");

    fromDiv.innerHTML = "";
    gapDiv.innerHTML  = "";
    toDiv.innerHTML   = "";

    excluded.forEach(item => {

     
        if (item.type === "from") {

            const txn = fromData.find(f =>
                f.transactionId.toString() === item.transactionId
            );
            if (!txn) return;

            const wrapper = document.createElement("div");
            wrapper.className = "d-flex align-items-start gap-2 mb-2 checkboxs";

            const checkbox = document.createElement("input");
            checkbox.type = "checkbox";
            checkbox.className = "from-check";
            checkbox.value = txn.transactionId;

            const card = document.createElement("div");
            card.className = "txn-card px-4 flex-grow-1 excluded";
            card.innerHTML = `
                <div>${txn.transactionType}</div>
                <div>${txn.date}</div>
                <div>$ ${txn.amount}</div>
            `;

            wrapper.appendChild(checkbox);
            wrapper.appendChild(card);
            fromDiv.appendChild(wrapper);

           
            gapDiv.appendChild(document.createElement("div"));
        }

    
        if (item.type === "to") {

            const txn = toData.find(t =>
                t.transactionId.toString() === item.transactionId
            );
            if (!txn) return;

            const wrapper = document.createElement("div");
            wrapper.className = "d-flex align-items-start gap-2 mb-2 checkboxs";

            const checkbox = document.createElement("input");
            checkbox.type = "checkbox";
            checkbox.className = "to-check";
            checkbox.value = txn.transactionId;

            const card = document.createElement("div");
            card.className = "txn-card px-4 flex-grow-1 excluded";
            card.innerHTML = `
                <div>${txn.transactionType}</div>
                <div>${txn.date}</div>
                <div>$ ${txn.amount}</div>
            `;

            wrapper.appendChild(checkbox);
            wrapper.appendChild(card);
            toDiv.appendChild(wrapper);
        }
    });
}



function includePairs() {

    document.getElementById("includeBtn").addEventListener("click", function () {

        const checked = document.querySelectorAll(".checkboxs input:checked");

        if (!checked.length) {
            alert("Please select at least one excluded transaction");
            return;
        }

        let excluded = JSON.parse(localStorage.getItem("excludedTxns")) || [];

        checked.forEach(cb => {

            const type  = cb.classList.contains("from-check") ? "from" : "to";
            const txnId = cb.value;

            
            excluded = excluded.filter(e =>
                !(e.type === type && e.transactionId === txnId)
            );

          
            const row = cb.closest(".checkboxs");
            if (row) row.remove();
        });

        localStorage.setItem("excludedTxns", JSON.stringify(excluded));

        alert("Selected transactions included back");

        
        location.reload();
    });
}


function Excluded(){
    document.getElementById("exclude").addEventListener("click", () => {

        const existing = JSON.parse(localStorage.getItem("excludedTxns")) || [];
        const newlySelected = [];
    
        document.querySelectorAll(".from-check:checked").forEach(cb => {
            newlySelected.push({
                type: "from",
                transactionId: cb.value
            });
        });
    
        document.querySelectorAll(".to-check:checked").forEach(cb => {
            newlySelected.push({
                type: "to",
                transactionId: cb.value
            });
        });
    
        if (!newlySelected.length) {
            alert("Please select at least one transaction to exclude");
            return;
        }

        const merged = [...existing];
    
        newlySelected.forEach(item => {
            const alreadyExists = merged.some(e =>
                e.type === item.type &&
                e.transactionId === item.transactionId
            );
    
            if (!alreadyExists) {
                merged.push(item);
            }
        });
    
        localStorage.setItem("excludedTxns", JSON.stringify(merged));
    
        console.log("Excluded Transactions:", merged);
    
        document.querySelectorAll(".from-check:checked, .to-check:checked")
            .forEach(cb => cb.closest(".d-flex").remove());
    });
    
}

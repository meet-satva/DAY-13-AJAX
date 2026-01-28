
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

    const fromCmp = JSON.parse(localStorage.getItem("fromCmp")) || [];
    const toCmp   = JSON.parse(localStorage.getItem("toCmp")) || [];
    const reconciledTxns = JSON.parse(localStorage.getItem("reconciledTxns")) || [];

    console.log("from:",fromCmp);

    const fromCmpList = document.getElementById("fromCmp");
    const gapList = document.getElementById("gap");
    const toCmpList   = document.getElementById("toCmp");

    fromCmpList.innerHTML = "";
    gapList.innerHTML = "";
    toCmpList.innerHTML = "";

       const unreconciledFrom = fromCmp.filter(f => {
        return !reconciledTxns.some(r => r.fromId === f.transactionId.toString());
    });

  
    const unreconciledTo = toCmp.filter(t => {
        return !reconciledTxns.some(r => r.toIds.includes(t.transactionId.toString()));
    });

  
    unreconciledFrom.forEach(txn => {

        const fromCmpContainer = document.createElement("div");
        fromCmpContainer.className = "txn-card px-4";
        fromCmpContainer.dataset.fromId = txn.transactionId;
        fromCmpContainer.dataset.amount = txn.amount;

        fromCmpContainer.innerHTML = `
            <span>${txn.transactionType} : ${txn.date}</span>
            <span>$${txn.amount}</span>
        `;
        fromCmpList.appendChild(fromCmpContainer);

        
        const gapContainer = document.createElement("div");
        gapContainer.className = "txn-gap";
        gapContainer.dataset.fromId = txn.transactionId;
        gapList.appendChild(gapContainer);
    });

    
    unreconciledTo.forEach(txn => {

        const div = document.createElement("div");
        div.className = "txn-card px-4";
        div.dataset.toId = txn.transactionId;
        div.dataset.amount = txn.amount; 

        div.innerHTML = `
            <span>${txn.transactionType} : ${txn.date}</span>
            <span>$${txn.amount}</span>
        `;

        toCmpList.appendChild(div);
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

    document.getElementById("reconciledBtn").addEventListener("click", function(e) {
   
        const reconciled = [];
        let wrong = false;
    
        document.querySelectorAll(".txn-gap").forEach(gap => {

            if (!gap.querySelector(".txn-card")) return;

            const isValid = validateGap(gap);
    
            if (!isValid) {
                wrong = true;
                return;
            }

            if (isValid) {
                reconciled.push({
                    fromId: gap.dataset.fromId,
                    toIds: [...gap.querySelectorAll(".txn-card")].map(c => c.dataset.toId)
                });
            }
        });

        if (wrong || reconciled.length === 0) {
            alert("Debit & Credit must match before reconciliation");
            return;
        }


        const getReconciled = JSON.parse(localStorage.getItem("reconciledTxns")) || [];

        reconciled.forEach(newItem => {
            const existingItem = getReconciled.find(e => e.fromId === newItem.fromId);
            if (existingItem) {

                newItem.toIds.forEach(id => {
                    if (!existingItem.toIds.includes(id)) {
                        existingItem.toIds.push(id);
                    }
                });
            } 
            else {
                getReconciled.push(newItem);
            }
        });

        localStorage.setItem("reconciledTxns", JSON.stringify(getReconciled));

        alert("Reconciliation successful ");
    });
}


function renderPairs() {

    const fromData = JSON.parse(localStorage.getItem('fromCmp')) || [];
    const toData = JSON.parse(localStorage.getItem('toCmp')) || [];
    const reconciledTxns = JSON.parse(localStorage.getItem('reconciledTxns')) || [];

    const fromDiv = document.getElementById('fromCmp');
    const toDiv = document.getElementById('toCmp');

  
    fromDiv.innerHTML = '';
    toDiv.innerHTML = '';

   
    reconciledTxns.forEach(pair => {

        const checkDiv = document.createElement("div");
        checkDiv.className = "d-flex align-items-center gap-2 mb-2 checkboxs";


        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.className = 'form-check-input me-2';
        checkbox.dataset.fromId = pair.fromId;

        checkDiv.appendChild(checkbox);
      
        const fromTxn = fromData.find(f => f.transactionId.toString() === pair.fromId);
        if (fromTxn) 
        {
            const fromItem = document.createElement('div');
            fromItem.className = 'txn-card px-4';
            fromItem.innerHTML = `
                ${fromTxn.transactionType} 
                ${fromTxn.date} 
               $ ${fromTxn.amount}
            `;
            checkDiv.appendChild(fromItem);
            fromDiv.appendChild(checkDiv);
        }   

       
        pair.toIds.forEach(toId => {
            const toTxn = toData.find(t => t.transactionId.toString() === toId);
            if (toTxn) 
            {
                const toItem = document.createElement('div');
                toItem.className = 'txn-card px-4';
                toItem.dataset.fromId = pair.fromId;
                toItem.dataset.toId = toTxn.transactionId;
                toItem.innerHTML = `
                    ${toTxn.transactionType}
                    ${toTxn.date}
                   $ ${toTxn.amount}
                `;

                toDiv.appendChild(toItem);
            }
        });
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
        localStorage.setItem("excludedTxns", JSON.stringify(excluded));
    
        alert("Selected pairs moved to Unreconciled");
    });
        
}


function renderExcluded() {

    const fromData = JSON.parse(localStorage.getItem("fromCmp")) || [];
    const toData = JSON.parse(localStorage.getItem("toCmp")) || [];
    const excluded = JSON.parse(localStorage.getItem("excludedTxns")) || [];

    const fromDiv = document.getElementById("fromCmp");
    const toDiv = document.getElementById("toCmp");

    fromDiv.innerHTML = "";
    toDiv.innerHTML = "";

    excluded.forEach(pair => {

       
        const row = document.createElement("div");
        row.className = "d-flex align-items-center gap-2 mb-2 checkboxs";

        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.className = "form-check-input";
        checkbox.dataset.fromId = pair.fromId;

        row.appendChild(checkbox);

        const fromTxn = fromData.find(f => f.transactionId.toString() === pair.fromId);
        if (fromTxn) {
            const fromItem = document.createElement("div");
            fromItem.className = "txn-card px-4 w-100";
            fromItem.innerHTML = `
                ${fromTxn.transactionType}
                ${fromTxn.date}
                $ ${fromTxn.amount}
            `;
            row.appendChild(fromItem);
        }

        fromDiv.appendChild(row);

     
        pair.toIds.forEach(toId => {
            const toTxn = toData.find(t => t.transactionId.toString() === toId);
            if (toTxn) {
                const toItem = document.createElement("div");
                toItem.className = "txn-card px-4";
                toItem.dataset.fromId = pair.fromId;
                toItem.dataset.toId = toTxn.transactionId;
                toItem.innerHTML = `
                    ${toTxn.transactionType}
                    ${toTxn.date}
                    $ ${toTxn.amount}
                `;
                toDiv.appendChild(toItem);
            }
        });
    });
}


function includePairs() {

    document.getElementById("includeBtn").addEventListener("click", function() {

        const checked = document.querySelectorAll(".checkboxs input:checked");

        if (!checked.length) {
            alert("Please select at least one excluded pair");
            return;
        }
    
        let reconciled = JSON.parse(localStorage.getItem("reconciledTxns")) || [];
        let excluded   = JSON.parse(localStorage.getItem("excludedTxns")) || [];
    
        checked.forEach(cb => {
            const fromId = cb.dataset.fromId;
    
            const pair = excluded.find(e => e.fromId === fromId);
            if (!pair) return;

            excluded = excluded.filter(e => e.fromId !== fromId);
    
            reconciled.push(pair);
    
            const row = cb.closest(".d-flex");
            if (row) row.remove();
        });
    
        localStorage.setItem("excludedTxns", JSON.stringify(excluded));
        localStorage.setItem("reconciledTxns", JSON.stringify(reconciled));
    
        alert("Included back to reconciled");
        
    });
   
}

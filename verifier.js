let EPOCHS = [];

function getMultiplier(gameHash, salt) {
    if (!salt) return "-";
    const hmac = CryptoJS.HmacSHA256(gameHash, salt).toString(CryptoJS.enc.Hex);
    const hex52 = hmac.slice(0, 13);
    const r = parseInt(hex52, 16);
    const X = r / Math.pow(2, 52);
    let multiplier = Math.floor(97 / (1 - X));
    multiplier = Math.max(100, Math.min(multiplier, 100000));
    return (multiplier / 100).toFixed(2) + "x";
}

function getPreviousHash(round, hash) {
    return CryptoJS.SHA256(`${round}:${hash}`).toString(CryptoJS.enc.Hex);
}

function findEpochForGame(gameId) {
    return EPOCHS.find(e => {
        const endId = e.start_game_id + e.chain_length - 1;
        return gameId >= e.start_game_id && gameId <= endId;
    });
}

document.addEventListener('DOMContentLoaded', async () => {
    EPOCHS = await import('./config.js').then(m => m.EPOCHS ?? []).catch(() => []);

    const inputRound = document.getElementById('input-round');
    const inputCommitment = document.getElementById('input-commitment');
    const inputHash = document.getElementById('input-hash');
    const inputIterations = document.getElementById('input-iterations');
    const btnVerify = document.getElementById('btn-verify');
    const resultsTable = document.getElementById('results-table');
    const errorBox = document.getElementById('error-box');

    const validateInputs = () => {
        const round = inputRound.value.trim();
        const commitment = inputCommitment.value.trim();
        const hash = inputHash.value.trim();
        const iterations = inputIterations.value.trim();
        const isValid = round && iterations && (hash || commitment);
        btnVerify.disabled = !isValid;
    };

    [inputRound, inputCommitment, inputHash, inputIterations].forEach(input => {
        input.addEventListener('input', validateInputs);
    });

    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.has('round')) inputRound.value = urlParams.get('round');
    if (urlParams.has('commitment')) inputCommitment.value = urlParams.get('commitment');
    if (urlParams.has('hash')) inputHash.value = urlParams.get('hash');
    
    validateInputs();

    btnVerify.addEventListener('click', () => {
        if (btnVerify.disabled) return;
        
        errorBox.classList.add('hidden');
        resultsTable.innerHTML = '';

        let currentRound = parseInt(inputRound.value);
        const providedCommitment = inputCommitment.value.trim();
        const providedHash = inputHash.value.trim();
        const iterations = parseInt(inputIterations.value);

        const epochData = findEpochForGame(currentRound);
        if (!epochData) {
            errorBox.textContent = EPOCHS.length === 0 ? "No epochs published yet." : "Epoch not found.";
            errorBox.classList.remove('hidden');
            return;
        }

        const salt = epochData.public_secret;
        let html = '';
        if (providedHash && providedCommitment) {
            const calculatedCommitment = getPreviousHash(currentRound, providedHash);
            if (calculatedCommitment !== providedCommitment) {
                errorBox.textContent = "COMMITMENT MISMATCH! Calculated: " + calculatedCommitment;
                errorBox.classList.remove('hidden');
                return;
            }
        }

        if (providedHash) {
            let currentHash = providedHash;
            for (let i = 0; i < iterations; i++) {
                if (currentRound < epochData.start_game_id) {
                    if (currentHash !== epochData.genesis_hash) {
                        errorBox.textContent = "COMMITMENT MISMATCH! Calculated: " + currentHash;
                        errorBox.classList.remove('hidden');
                    }
                    html += `
                        <tr class="border-b border-gray-700 hover:bg-gray-800 transition-colors opacity-75">
                            <td class="p-3 text-purple-400 font-bold">GENESIS</td>
                            <td class="p-3 text-gray-500 font-bold">-</td>
                            <td class="p-3 font-mono text-xs text-gray-400 break-all">${currentHash}</td>
                        </tr>
                    `;
                    break;
                }

                const multiplier = getMultiplier(currentHash, salt);
                html += `
                    <tr class="border-b border-gray-700 hover:bg-gray-800 transition-colors">
                        <td class="p-3 text-blue-400 font-bold">#${currentRound}</td>
                        <td class="p-3 text-green-400 font-bold">${multiplier}</td>
                        <td class="p-3 font-mono text-xs text-gray-400 break-all">${currentHash}</td>
                    </tr>
                `;
                currentHash = getPreviousHash(currentRound, currentHash);
                currentRound--;
            }
        } else if (providedCommitment) {
            html += `
                <tr class="border-b border-gray-700 hover:bg-gray-800 transition-colors opacity-50">
                    <td class="p-3 text-blue-400 font-bold">#${currentRound}</td>
                    <td class="p-3 text-gray-500 font-bold">-</td>
                    <td class="p-3 font-mono text-xs text-gray-500 break-all">Pending</td>
                </tr>
            `;
            let currentHash = providedCommitment;
            currentRound--;
            
            for (let i = 0; i < iterations - 1; i++) {
                if (currentRound < epochData.start_game_id) {
                    if (currentHash !== epochData.genesis_hash) {
                        errorBox.textContent = "COMMITMENT MISMATCH! Calculated: " + currentHash;
                        errorBox.classList.remove('hidden');
                    }
                    html += `
                        <tr class="border-b border-gray-700 hover:bg-gray-800 transition-colors opacity-75">
                            <td class="p-3 text-purple-400 font-bold">GENESIS</td>
                            <td class="p-3 text-gray-500 font-bold">-</td>
                            <td class="p-3 font-mono text-xs text-gray-400 break-all">${currentHash}</td>
                        </tr>
                    `;
                    break;
                }

                const multiplier = getMultiplier(currentHash, salt);
                html += `
                    <tr class="border-b border-gray-700 hover:bg-gray-800 transition-colors">
                        <td class="p-3 text-blue-400 font-bold">#${currentRound}</td>
                        <td class="p-3 text-green-400 font-bold">${multiplier}</td>
                        <td class="p-3 font-mono text-xs text-gray-400 break-all">${currentHash}</td>
                    </tr>
                `;
                currentHash = getPreviousHash(currentRound, currentHash);
                currentRound--;
            }
        }

        resultsTable.innerHTML = html;
    });

    if (!btnVerify.disabled && urlParams.has('round') && (urlParams.has('hash') || urlParams.has('commitment'))) {
        btnVerify.click();
    }
});

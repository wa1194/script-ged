// ==UserScript==
// @name         5. [INDEPENDENTE] Extrator e Banco de Dados GED V5 + Fullscreen e Print
// @namespace    http://tampermonkey.net/
// @version      5.1
// @description  Filtro de visibilidade, tela cheia e impressão de turmas isoladas.
// @author       Walter / AI
// @match        *://sigeduca.seduc.mt.gov.br/ged/*hwgedteladocumento.aspx*
// @grant        none
// ==/UserScript==

(function() {
    'use strict';

    const nomesMeses = ["", "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

    // Mantivemos o bloqueio de impressão na página principal para evitar erros do Sigeduca,
    // mas criamos uma função nova para imprimir em uma aba separada (veja abaixo).
    window.print = function() { console.log('Impressão da página principal bloqueada pelo script.'); };

    // --- FUNÇÕES DO BANCO DE DADOS ---
    function getDB() { return JSON.parse(localStorage.getItem('gedDB_Alunos') || '{}'); }
    function saveDB(db) { localStorage.setItem('gedDB_Alunos', JSON.stringify(db)); }

    // --- INTERFACE DO USUÁRIO (UI) ---
    let painel = document.createElement('div');
    painel.id = "gedBotPanel";
    painel.innerHTML = `
        <div style="display:flex; justify-content: space-between; align-items: center; margin-bottom: 10px; border-bottom: 1px solid #444; padding-bottom: 10px;">
            <h2 style='margin:0; font-size:16px;'>🤖 SCANNER GED V5.1</h2>
            <div>
                <button id="btnAbaExtrair" style="background:#3498db; color:#fff; border:none; padding:6px 12px; cursor:pointer; border-radius:4px; margin-right:5px;">📥 Extrair</button>
                <button id="btnAbaBanco" style="background:#f39c12; color:#fff; border:none; padding:6px 12px; cursor:pointer; border-radius:4px; margin-right:5px;">🗄️ Ver Banco</button>
                <button id="btnMaximizar" style="background:#8e44ad; color:#fff; border:none; padding:6px 10px; cursor:pointer; border-radius:4px; margin-right:5px;" title="Tela Cheia">🗖</button>
                <button id="btnMinimizar" style="background:#e74c3c; color:#fff; border:none; padding:6px 10px; cursor:pointer; border-radius:4px;">_</button>
            </div>
        </div>

        <div id="abaExtracao">
            <button id="btnTestar" style="width:100%; background:#27ae60; color:#fff; border:none; padding:10px; font-weight:bold; font-size:14px; cursor:pointer; border-radius:4px; margin-bottom:10px;">🔍 INICIAR EXTRAÇÃO DESTA PÁGINA</button>
            <div id="areaResultado" style="background:#fff; color:#000; max-height:350px; overflow-y:auto; padding:10px; font-size:12px; border-radius:4px; text-align:left;">
                Aguardando comando...
            </div>
        </div>

        <div id="abaBanco" style="display:none; text-align:left;">
            <div style="margin-bottom:10px; display:flex; gap:10px;">
                <select id="selectSerie" style="padding:5px; border-radius:4px; flex:1;"></select>
                <input type="text" id="inputPesquisa" placeholder="Pesquisar aluno..." style="padding:5px; border-radius:4px; flex:1.5;">
                <button id="btnImprimirTurma" style="background:#2c3e50; color:#fff; border:1px solid #fff; padding:5px 10px; cursor:pointer; border-radius:4px; flex:0.5;" title="Imprimir a turma selecionada">🖨️ Imprimir</button>
            </div>
            <div id="areaBanco" style="background:#fff; color:#000; max-height:300px; overflow-y:auto; padding:10px; font-size:12px; border-radius:4px; text-align:left;">
                Selecione uma série para visualizar.
            </div>
            <div style="margin-top:10px; text-align:right;">
                <button id="btnLimparBanco" style="background:#c0392b; color:#fff; border:none; padding:5px 10px; font-size:11px; cursor:pointer; border-radius:4px;">Limpar Todo o Banco</button>
            </div>
        </div>
    `;
    painel.style.cssText = "position:fixed; top:10px; right:10px; width:450px; background:#2c3e50; color:#fff; text-align:center; z-index:99999; padding:15px; font-family:Arial; box-shadow: 0 10px 30px rgba(0,0,0,0.5); border-radius:8px; transition: all 0.3s ease;";
    document.body.appendChild(painel);

    // --- CONTROLES DA INTERFACE ---
    let isMinimized = false;
    let isMaximized = false; // NOVO: Controle de Tela Cheia

    document.getElementById('btnMinimizar').onclick = () => {
        isMinimized = !isMinimized;
        isMaximized = false; // Se minimizar, sai da tela cheia
        document.getElementById('btnMaximizar').innerText = "🗖";

        document.getElementById('abaExtracao').style.display = isMinimized ? 'none' : 'block';
        document.getElementById('abaBanco').style.display = 'none';

        painel.style.width = isMinimized ? "250px" : "450px";
        painel.style.height = "auto";
        painel.style.top = "10px";
        painel.style.right = "10px";
        document.getElementById('areaBanco').style.maxHeight = "300px";
        document.getElementById('areaResultado').style.maxHeight = "350px";
        document.getElementById('btnMinimizar').innerText = isMinimized ? "⬜" : "_";
    };

    // NOVO: Lógica de Maximizar (Fullscreen)
    document.getElementById('btnMaximizar').onclick = () => {
        isMaximized = !isMaximized;
        if (isMinimized) {
            isMinimized = false; // Tira do minimizado se estiver
            document.getElementById('btnMinimizar').innerText = "_";
            document.getElementById('abaExtracao').style.display = 'none';
            document.getElementById('abaBanco').style.display = 'block'; // Abre direto no banco ao maximizar
        }

        if (isMaximized) {
            painel.style.width = "95vw";
            painel.style.height = "95vh";
            painel.style.top = "2.5vh";
            painel.style.right = "2.5vw";
            document.getElementById('areaBanco').style.maxHeight = "75vh";
            document.getElementById('areaResultado').style.maxHeight = "75vh";
            document.getElementById('btnMaximizar').innerText = "🗗"; // Ícone de restaurar
        } else {
            painel.style.width = "450px";
            painel.style.height = "auto";
            painel.style.top = "10px";
            painel.style.right = "10px";
            document.getElementById('areaBanco').style.maxHeight = "300px";
            document.getElementById('areaResultado').style.maxHeight = "350px";
            document.getElementById('btnMaximizar').innerText = "🗖"; // Ícone de maximizar
        }
    };

    document.getElementById('btnAbaExtrair').onclick = () => {
        if(isMinimized) document.getElementById('btnMinimizar').click();
        document.getElementById('abaExtracao').style.display = 'block';
        document.getElementById('abaBanco').style.display = 'none';
    };

    document.getElementById('btnAbaBanco').onclick = () => {
        if(isMinimized) document.getElementById('btnMinimizar').click();
        document.getElementById('abaExtracao').style.display = 'none';
        document.getElementById('abaBanco').style.display = 'block';
        atualizarListaSeries();
    };

    document.getElementById('btnLimparBanco').onclick = () => {
        if(confirm("TEM CERTEZA? Isso apagará todos os dados salvos!")) {
            localStorage.removeItem('gedDB_Alunos');
            atualizarListaSeries();
            window.ultimaExtracao = null;
            document.getElementById('areaResultado').innerHTML = "Aguardando comando...";
            document.getElementById('areaBanco').innerHTML = "Banco limpo com sucesso.";
        }
    };

    // NOVO: Lógica de Impressão da Turma Selecionada
    document.getElementById('btnImprimirTurma').onclick = () => {
        let serie = document.getElementById('selectSerie').value;
        if(!serie) {
            alert("Por favor, selecione uma série/turma primeiro!");
            return;
        }

        let db = getDB();
        let alunosDaSerie = Object.values(db[serie]);
        if(alunosDaSerie.length === 0) {
            alert("Esta turma não tem alunos salvos.");
            return;
        }

        alunosDaSerie.sort((a, b) => a.nome.localeCompare(b.nome));

        // Cria o HTML para a página de impressão
        let htmlImpressao = `
            <html>
            <head>
                <title>Relatório - ${serie}</title>
                <style>
                    body { font-family: Arial, sans-serif; padding: 20px; }
                    h2 { text-align: center; border-bottom: 2px solid #000; padding-bottom: 10px; }
                    table { width: 100%; border-collapse: collapse; margin-top: 20px; font-size: 12px; }
                    th, td { border: 1px solid #000; padding: 6px; text-align: left; }
                    th { background-color: #f2f2f2; }
                    .falta-red { color: red; font-weight: bold; }
                    @media print {
                        button { display: none; } /* Esconde o botão na hora de imprimir */
                    }
                </style>
            </head>
            <body>
                <h2>Relatório de Faltas - Turma: ${serie}</h2>
                <button onclick="window.print()" style="padding:10px; font-size:14px; cursor:pointer; margin-bottom:15px;">🖨️ Iniciar Impressão</button>
                <table>
                    <tr>
                        <th style="width: 50%;">Nome do Aluno (Matrícula)</th>
                        <th>Detalhamento de Faltas por Mês</th>
                        <th style="text-align: center; width: 10%;">Total de Faltas</th>
                    </tr>
        `;

        alunosDaSerie.forEach(aluno => {
            let histFaltas = "";
            let somaTotal = 0;
            for(let m in aluno.faltasPorMes) {
                let f = aluno.faltasPorMes[m];
                somaTotal += f;
                let cor = f > 0 ? "falta-red" : "";
                if(f > 0) { // Na impressão, geralmente só queremos destacar quem tem falta (opcional)
                    histFaltas += `<span class="${cor}">${nomesMeses[m]}: ${f}</span> | `;
                } else {
                    histFaltas += `<span>${nomesMeses[m]}: ${f}</span> | `;
                }
            }
            // Remove o último " | "
            histFaltas = histFaltas.slice(0, -3);

            htmlImpressao += `
                <tr>
                    <td><b>${aluno.nome}</b><br><span style="font-size:10px; color:#555;">${aluno.matricula}</span></td>
                    <td>${histFaltas || "Sem registros"}</td>
                    <td style="text-align: center; font-weight: bold; font-size: 14px;">${somaTotal}</td>
                </tr>
            `;
        });

        htmlImpressao += `
                </table>
            </body>
            </html>
        `;

        // Abre uma nova janela e joga o HTML lá dentro
        let printWindow = window.open('', '_blank');
        printWindow.document.write(htmlImpressao);
        printWindow.document.close();

        // Foca na nova janela (alguns navegadores exigem isso)
        printWindow.focus();
    };

    // --- LÓGICA DE EXTRAÇÃO BLINDADA (Inalterada, apenas formatada) ---
    document.getElementById('btnTestar').onclick = () => {
        document.getElementById('areaResultado').innerHTML = "<b>Analisando visibilidade das tabelas...</b>";
        setTimeout(executarScanner, 500);
    };

    function executarScanner() {
        try {
            let textoPagina = document.body.innerText;
            let hashPagina = textoPagina.length;

            if (window.ultimaExtracao === hashPagina) {
                alert("⚠️ Dados desta tela já foram extraídos.\n\nAbra outra página no SIGEDUCA se quiser somar mais dados.");
                document.getElementById('areaResultado').innerHTML = "<span style='color:#f39c12; font-weight:bold;'>Extração ignorada (evitando duplicidade).</span>";
                return;
            }

            let serieMatch = textoPagina.match(/(?:Série\/Ano|Turma):\s*(.*?)\s*(?:Turno|Turma|Disciplina)/i);
            let serieAtual = serieMatch ? serieMatch[1].trim() : "";
            if (!serieAtual || serieAtual.length < 2) {
                serieAtual = prompt("Série/Turma não identificada automaticamente. Digite:");
                if (!serieAtual) {
                    document.getElementById('areaResultado').innerHTML = "<span style='color:red;'>Cancelado.</span>";
                    return;
                }
            }
            serieAtual = serieAtual.toUpperCase();

            let todasTabelas = document.querySelectorAll("table");
            let tabelasValidas = [];

            for (let tb of todasTabelas) {
                if (tb.offsetWidth === 0 || tb.offsetHeight === 0) continue;

                let txt = tb.innerText.toUpperCase();
                if (txt.includes("DIAS LETIVOS") && txt.includes("ALUNO")) {
                    let innerTables = tb.querySelectorAll("table");
                    let temTabelaValidaDentro = false;
                    for (let inner of innerTables) {
                        if (inner.innerText.toUpperCase().includes("DIAS LETIVOS")) {
                            temTabelaValidaDentro = true;
                            break;
                        }
                    }
                    if (!temTabelaValidaDentro) tabelasValidas.push(tb);
                }
            }

            let tempAlunos = {};

            for (let tb of tabelasValidas) {
                let trs = tb.querySelectorAll("tr");
                let mesesAtual = [];

                for (let i = 0; i < trs.length; i++) {
                    let tr = trs[i];
                    let txt = tr.innerText.toUpperCase();

                    if (txt.includes("ALUNO") && txt.includes("DIAS LETIVOS")) {
                        let dateRow = trs[i+1];
                        if (dateRow) {
                            mesesAtual = [];
                            let dateTds = dateRow.querySelectorAll("td, th");
                            for (let td of dateTds) {
                                let text = td.innerText.trim();
                                let lines = text.split(/\r?\n/);
                                let mesNum = null;

                                if (lines.length >= 2) mesNum = parseInt(lines[1], 10);
                                else if (text.includes('/')) mesNum = parseInt(text.split('/')[1], 10);

                                mesesAtual.push(isNaN(mesNum) ? null : mesNum);
                            }
                        }
                        continue;
                    }

                    let tds = tr.querySelectorAll("td");
                    if (tds.length >= 5 && mesesAtual.length > 0) {
                        let matricula = tds[0].innerText.trim();
                        if (/^\d{4,}$/.test(matricula)) {
                            let nome = tds[2].innerText.trim();
                            if(nome.toUpperCase().includes("ALUNO")) continue;

                            if (!tempAlunos[matricula]) tempAlunos[matricula] = { nome: nome, faltasPorMes: {} };

                            for (let k = 0; k < mesesAtual.length; k++) {
                                let m = mesesAtual[k];
                                if (m !== null) {
                                    if (tempAlunos[matricula].faltasPorMes[m] === undefined) tempAlunos[matricula].faltasPorMes[m] = 0;

                                    let cell = tds[3 + k];
                                    if (cell) {
                                        let count = (cell.innerText.toUpperCase().trim().match(/F/g) || []).length;
                                        tempAlunos[matricula].faltasPorMes[m] += count;
                                    }
                                }
                            }
                        }
                    }
                }
            }

            let db = getDB();
            if (!db[serieAtual]) db[serieAtual] = {};
            let totalSalvos = 0;

            for (let mat in tempAlunos) {
                if (!db[serieAtual][mat]) db[serieAtual][mat] = { nome: tempAlunos[mat].nome, matricula: mat, faltasPorMes: {} };
                for (let m in tempAlunos[mat].faltasPorMes) {
                    if (db[serieAtual][mat].faltasPorMes[m] === undefined) db[serieAtual][mat].faltasPorMes[m] = 0;
                    db[serieAtual][mat].faltasPorMes[m] += tempAlunos[mat].faltasPorMes[m];
                }
                totalSalvos++;
            }
            saveDB(db);
            window.ultimaExtracao = hashPagina;

            if(totalSalvos > 0) {
                let htmlTabela = `<div style="color:#27ae60; font-weight:bold; margin-bottom:10px;">✅ Leitura Concluída (Filtro Anti-Clone ativado)!</div>`;
                htmlTabela += `<table border="1" style="width:100%; border-collapse: collapse; text-align:left; color:#000;">
                                <tr style="background:#eee;"><th>Aluno</th><th style="text-align:center;">Mês</th><th style="text-align:center;">Faltas (Aqui)</th></tr>`;
                for(let mat in tempAlunos) {
                    let alu = tempAlunos[mat];
                    for(let m in alu.faltasPorMes) {
                         let f = alu.faltasPorMes[m];
                         let cor = f > 0 ? 'color:red; font-weight:bold;' : 'color:green;';
                         htmlTabela += `<tr><td style="padding:4px; font-size:11px;">${alu.nome}</td><td style="text-align:center;">${nomesMeses[parseInt(m)]}</td><td style="text-align:center; ${cor}">${f}</td></tr>`;
                    }
                }
                htmlTabela += `</table>`;
                document.getElementById('areaResultado').innerHTML = htmlTabela;
            } else {
                document.getElementById('areaResultado').innerHTML = "<span style='color:red;'>Nenhum aluno válido na tela.</span>";
            }

        } catch (e) {
            document.getElementById('areaResultado').innerHTML = `<span style='color:red;'><b>Erro:</b> ${e.message}</span>`;
            console.error(e);
        }
    }

    // --- BANCO DE DADOS (VISUALIZAÇÃO) ---
    function atualizarListaSeries() {
        let db = getDB();
        let select = document.getElementById('selectSerie');
        select.innerHTML = '<option value="">Escolha a Série...</option>';
        let series = Object.keys(db).sort();
        if(series.length === 0) { document.getElementById('areaBanco').innerHTML = "Banco vazio."; return; }
        series.forEach(s => select.innerHTML += `<option value="${s}">${s}</option>`);
        select.onchange = renderizarBanco;
        document.getElementById('inputPesquisa').onkeyup = renderizarBanco;
    }

    function renderizarBanco() {
        let db = getDB();
        let serie = document.getElementById('selectSerie').value;
        let pesquisa = document.getElementById('inputPesquisa').value.toLowerCase();
        let area = document.getElementById('areaBanco');

        if(!serie) { area.innerHTML = "Selecione uma série."; return; }
        let alunosDaSerie = Object.values(db[serie]);
        if(pesquisa) alunosDaSerie = alunosDaSerie.filter(a => a.nome.toLowerCase().includes(pesquisa) || a.matricula.includes(pesquisa));
        if(alunosDaSerie.length === 0) { area.innerHTML = "Nenhum aluno encontrado."; return; }

        alunosDaSerie.sort((a, b) => a.nome.localeCompare(b.nome));

        let html = `<table border="1" style="width:100%; border-collapse: collapse; text-align:left; color:#000; font-size:11px;">
                        <tr style="background:#eee;"><th style="padding:4px;">Aluno</th><th style="padding:4px; text-align:center;">Total no Banco</th></tr>`;
        alunosDaSerie.forEach(aluno => {
            let histFaltas = "";
            let somaTotal = 0;
            for(let m in aluno.faltasPorMes) {
                let f = aluno.faltasPorMes[m];
                somaTotal += f;
                let cor = f > 0 ? "color:red;" : "color:green;";
                histFaltas += `<span style="display:inline-block; border:1px solid #ccc; padding:2px 4px; margin:1px; border-radius:3px; background:#f9f9f9; ${cor}">${nomesMeses[m]}: <b>${f}</b></span> `;
            }
            html += `<tr><td style="padding:4px;"><b>${aluno.nome}</b><br><span style="font-size:9px; color:#555;">Mat: ${aluno.matricula}</span></td>
                     <td style="padding:4px;">${histFaltas} <br><b style="font-size:10px;">Total = ${somaTotal}</b></td></tr>`;
        });
        html += `</table>`;
        area.innerHTML = html;
    }
})();

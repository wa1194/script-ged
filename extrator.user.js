// ==UserScript==
// @name         5.2 [INDEPENDENTE] Extrator e Banco de Dados GED V5 + Fullscreen e Excel
// @namespace    http://tampermonkey.net/
// @version      5.2
// @description  Filtro de visibilidade, tela cheia e exportação para Excel.
// @author       Walter / AI
// @match        *://sigeduca.seduc.mt.gov.br/ged/*hwgedteladocumento.aspx*
// @grant        none
// ==/UserScript==

(function() {
    'use strict';

    // Ocultar o painel do script ao imprimir a página nativa do Sigeduca
    const style = document.createElement('style');
    style.innerHTML = `@media print { #gedBotPanel { display: none !important; } }`;
    document.head.appendChild(style);

    const nomesMeses = ["", "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

    window.print = function() { console.log('Impressão da página principal bloqueada pelo script.'); };

    // --- FUNÇÕES DO BANCO DE DADOS ---
    function getDB() { return JSON.parse(localStorage.getItem('gedDB_Alunos') || '{}'); }
    function saveDB(db) { localStorage.setItem('gedDB_Alunos', JSON.stringify(db)); }

    // --- INTERFACE DO USUÁRIO (UI) ---
    let painel = document.createElement('div');
    painel.id = "gedBotPanel";
    painel.innerHTML = `
        <div style="display:flex; justify-content: space-between; align-items: center; margin-bottom: 10px; border-bottom: 1px solid #444; padding-bottom: 10px;">
            <h2 style='margin:0; font-size:16px;'>🤖 SCANNER GED V5.2</h2>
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
                <button id="btnExportarExcel" style="background:#217346; color:#fff; border:1px solid #fff; padding:5px 10px; cursor:pointer; border-radius:4px; flex:0.5;" title="Baixar relatório em Excel">📊 Excel</button>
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
    let isMaximized = false;

    document.getElementById('btnMinimizar').onclick = () => {
        isMinimized = !isMinimized;
        isMaximized = false;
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

    document.getElementById('btnMaximizar').onclick = () => {
        isMaximized = !isMaximized;
        if (isMinimized) {
            isMinimized = false;
            document.getElementById('btnMinimizar').innerText = "_";
            document.getElementById('abaExtracao').style.display = 'none';
            document.getElementById('abaBanco').style.display = 'block';
        }

        if (isMaximized) {
            painel.style.width = "95vw";
            painel.style.height = "95vh";
            painel.style.top = "2.5vh";
            painel.style.right = "2.5vw";
            document.getElementById('areaBanco').style.maxHeight = "75vh";
            document.getElementById('areaResultado').style.maxHeight = "75vh";
            document.getElementById('btnMaximizar').innerText = "🗗";
        } else {
            painel.style.width = "450px";
            painel.style.height = "auto";
            painel.style.top = "10px";
            painel.style.right = "10px";
            document.getElementById('areaBanco').style.maxHeight = "300px";
            document.getElementById('areaResultado').style.maxHeight = "350px";
            document.getElementById('btnMaximizar').innerText = "🗖";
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

    // NOVO: Lógica de Exportação para Excel (CSV)
    document.getElementById('btnExportarExcel').onclick = () => {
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

        // Ordena por nome
        alunosDaSerie.sort((a, b) => a.nome.localeCompare(b.nome));

        // Descobre quais meses têm dados registrados nesta turma
        let mesesUsados = new Set();
        alunosDaSerie.forEach(a => {
            Object.keys(a.faltasPorMes).forEach(m => mesesUsados.add(parseInt(m)));
        });
        let mesesOrdenados = Array.from(mesesUsados).sort((a,b) => a - b);

        // Monta o cabeçalho do arquivo
        let csvContent = "Nome do Aluno;Matrícula;";
        mesesOrdenados.forEach(m => {
            csvContent += `${nomesMeses[m]};`;
        });
        csvContent += "Total de Faltas\n";

        // Preenche as linhas de cada aluno
        alunosDaSerie.forEach(aluno => {
            // A matrícula vai com '=""' para o Excel não transformar os zeros à esquerda em número comum
            let linha = `"${aluno.nome}";="${aluno.matricula}";`;
            let somaTotal = 0;

            mesesOrdenados.forEach(m => {
                let faltas = aluno.faltasPorMes[m] || 0;
                somaTotal += faltas;
                linha += `${faltas};`;
            });

            linha += `${somaTotal}\n`;
            csvContent += linha;
        });

        // O \uFEFF força o Excel a reconhecer o formato UTF-8 (mantendo a acentuação correta)
        let blob = new Blob(["\uFEFF" + csvContent], { type: 'text/csv;charset=utf-8;' });
        let url = URL.createObjectURL(blob);

        let link = document.createElement("a");
        link.setAttribute("href", url);
        // Gera um nome de arquivo limpo, removendo caracteres especiais da série
        let nomeArquivo = `Relatorio_Faltas_${serie.replace(/[^a-zA-Z0-9 ]/g, "").trim().replace(/\s+/g, "_")}.csv`;
        link.setAttribute("download", nomeArquivo);

        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    // --- LÓGICA DE EXTRAÇÃO BLINDADA ---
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

const $ = (id) => document.getElementById(id);
const lista = $('lista');
const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

let beneficiarios = [];
let editandoId = null;
let excluindoId = null;

// ---------- máscaras ----------
const mascaraCPF = (v) => {
  v = v.replace(/\D/g, '').slice(0, 11);
  return v.replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})$/, '$1-$2');
};
const mascaraTel = (v) => {
  v = v.replace(/\D/g, '').slice(0, 11);
  if (v.length <= 2) return v ? `(${v}` : '';
  if (v.length <= 6) return `(${v.slice(0, 2)}) ${v.slice(2)}`;
  if (v.length <= 10) return `(${v.slice(0, 2)}) ${v.slice(2, 6)}-${v.slice(6)}`;
  return `(${v.slice(0, 2)}) ${v.slice(2, 7)}-${v.slice(7)}`;
};
[['cpf', mascaraCPF], ['e-cpf', mascaraCPF], ['telefone', mascaraTel], ['e-telefone', mascaraTel]].forEach(([id, fn]) => {
  $(id).addEventListener('input', (e) => { e.target.value = fn(e.target.value); });
});

// ---------- API ----------
async function api(url, opcoes) {
  const r = await fetch(url, { headers: { 'Content-Type': 'application/json' }, ...opcoes });
  if (!r.ok) {
    const corpo = await r.json().catch(() => ({}));
    throw new Error(corpo.erro || 'Erro na requisição.');
  }
  return r.status === 204 ? null : r.json();
}

async function carregar() {
  try {
    beneficiarios = await api('/clientes');
    desenhar();
  } catch (e) {
    alert(e.message);
  }
}

function esc(t) {
  return String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function desenhar() {
  if (!beneficiarios.length) {
    lista.innerHTML = '<tr><td colspan="6" class="vazio">Nenhum beneficiário cadastrado.</td></tr>';
    return;
  }
  lista.innerHTML = beneficiarios.map((b) => `
    <tr>
      <td>${b.id}</td>
      <td>${esc(b.nome)}</td>
      <td>${esc(b.cpf)}</td>
      <td>${esc(b.telefone)}</td>
      <td>${b.renda === null ? '' : moeda.format(b.renda)}</td>
      <td class="acoes">
        <button class="btn-editar" data-editar="${b.id}">Editar</button>
        <button class="btn-excluir" data-excluir="${b.id}">Excluir</button>
      </td>
    </tr>`).join('');
}

// ---------- cadastrar ----------
$('form-cadastro').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await api('/clientes', {
      method: 'POST',
      body: JSON.stringify({ nome: $('nome').value, cpf: $('cpf').value, telefone: $('telefone').value, renda: $('renda').value }),
    });
    e.target.reset();
    carregar();
  } catch (err) {
    alert(err.message);
  }
});

// ---------- botões da tabela ----------
lista.addEventListener('click', (e) => {
  const ed = e.target.dataset.editar;
  const ex = e.target.dataset.excluir;
  if (ed) {
    const b = beneficiarios.find((x) => x.id === Number(ed));
    editandoId = b.id;
    $('e-nome').value = b.nome;
    $('e-cpf').value = b.cpf || '';
    $('e-telefone').value = b.telefone || '';
    $('e-renda').value = b.renda ?? '';
    $('modal-editar').hidden = false;
  }
  if (ex) {
    excluindoId = Number(ex);
    $('modal-excluir').hidden = false;
  }
});

// ---------- salvar edição ----------
$('form-editar').addEventListener('submit', async (e) => {
  e.preventDefault();
  try {
    await api(`/clientes/${editandoId}`, {
      method: 'PUT',
      body: JSON.stringify({ nome: $('e-nome').value, cpf: $('e-cpf').value, telefone: $('e-telefone').value, renda: $('e-renda').value }),
    });
    fecharModais();
    carregar();
  } catch (err) {
    alert(err.message);
  }
});

// ---------- confirmar exclusão ----------
$('confirmar-excluir').addEventListener('click', async () => {
  try {
    await api(`/clientes/${excluindoId}`, { method: 'DELETE' });
    fecharModais();
    carregar();
  } catch (err) {
    alert(err.message);
  }
});

// ---------- fechar modais ----------
function fecharModais() {
  $('modal-editar').hidden = true;
  $('modal-excluir').hidden = true;
  editandoId = excluindoId = null;
}
document.querySelectorAll('[data-fechar]').forEach((b) => b.addEventListener('click', fecharModais));
document.querySelectorAll('.overlay').forEach((o) => o.addEventListener('click', (e) => { if (e.target === o) fecharModais(); }));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') fecharModais(); });

carregar();

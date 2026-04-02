const BOARD_ID = '5033664702';

async function gqlFetch(apiKey, query) {
  const res = await fetch('https://api.monday.com/v2', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': apiKey
    },
    body: JSON.stringify({ query })
  });
  const json = await res.json();
  if (json.errors) throw new Error(json.errors[0].message);
  return json.data;
}

async function getProjectsLivres(apiKey) {
  const query = `{
    boards(ids: ${BOARD_ID}) {
      items_page(limit: 100) {
        items {
          id
          name
          column_values { id type text }
        }
      }
    }
  }`;

  const data = await gqlFetch(apiKey, query);
  const items = data?.boards?.[0]?.items_page?.items || [];

  // Filtrer côté client sur le statut "8-Prog/Livré" ou texte "Livré"
  return items.filter(item => {
    const statusCol = item.column_values.find(c => c.id === 'statut_prod__1');
    if (!statusCol) return false;
    const t = (statusCol.text || '').toLowerCase();
    return t.includes('livré') || t.includes('livre') || t.includes('8-prog');
  }).map(item => ({ id: item.id, name: item.name }));
}

async function setArchived(apiKey, itemId) {
  // Trouver la colonne statut et y écrire "Archivé"
  const query = `mutation {
    change_column_value(
      board_id: ${BOARD_ID},
      item_id: ${itemId},
      column_id: "color_mm219hny",
      value: "{\\"label\\":\\"Archivé\\"}"
    ) { id }
  }`;
  try {
    await gqlFetch(apiKey, query);
    return { ok: true };
  } catch(e) {
    console.warn('Monday setArchived failed:', e.message);
    return { ok: false, error: e.message };
  }
}

module.exports = { getProjectsLivres, setArchived };

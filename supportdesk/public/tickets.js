const ticketList = document.querySelector('#ticket-list');
const ticketMessage = document.querySelector('#ticket-message');
const ticketErrorBanner = document.querySelector('#ticket-error-banner');
const ticketStatuses = ['Open', 'In Progress', 'Closed'];

function getSupporter() {
    try {
        const supporter = JSON.parse(sessionStorage.getItem('supportdesk.supporter'));
        if (supporter && typeof supporter.name === 'string' && typeof supporter.id === 'string') {
            return supporter;
        }
    } catch (error) {
        sessionStorage.removeItem('supportdesk.supporter');
    }
    return null;
}

function createTicketItem(ticket, supporter) {
    const item = document.createElement('li');
    item.className = 'ticket-item';

    const heading = document.createElement('h2');
    heading.className = 'ticket-title';
    heading.textContent = ticket.title;

    const description = document.createElement('p');
    description.className = 'ticket-description';
    description.textContent = ticket.description;

    const status = document.createElement('p');
    status.className = 'ticket-status';

    const statusLabel = document.createElement('span');
    setStatusDot(statusLabel, ticket.status);
    statusLabel.setAttribute('aria-hidden', 'true');

    const ownerId = ticket.owner && typeof ticket.owner === 'object'
        ? ticket.owner._id
        : ticket.owner;
    const isOwner = String(ownerId) === supporter.id;

    status.append(statusLabel);
    if (isOwner) {
        const statusSelect = document.createElement('select');
        statusSelect.className = 'ticket-status-select';
        statusSelect.setAttribute('aria-label', `Status for ${ticket.title}`);
        for (const ticketStatus of ticketStatuses) {
            const option = document.createElement('option');
            option.value = ticketStatus;
            option.textContent = ticketStatus;
            statusSelect.append(option);
        }
        statusSelect.value = ticket.status;
        statusSelect.dataset.previousStatus = ticket.status;
        statusSelect.addEventListener('change', () => {
            updateTicketStatus(ticket._id, supporter, statusSelect, statusLabel);
        });
        status.append(statusSelect);
    } else {
        const statusText = document.createElement('span');
        statusText.textContent = ticket.status;
        status.append(statusText);
    }

    item.append(heading, description, status);

    if (ownerId) {
        const ownerMessage = document.createElement('p');
        ownerMessage.className = 'ticket-owner';
        if (isOwner) {
            ownerMessage.textContent = 'Assigned to me';
        } else {
            const ownerName = ticket.owner && typeof ticket.owner === 'object'
                ? ticket.owner.name
                : null;
            ownerMessage.textContent = ownerName
                ? `Already assigned to ${ownerName}`
                : 'Already assigned';
        }
        item.append(ownerMessage);
        return item;
    }

    const assignButton = document.createElement('button');
    assignButton.className = 'button assign-button';
    assignButton.type = 'button';
    assignButton.textContent = 'Assigned to me';
    assignButton.addEventListener('click', () => assignTicket(ticket._id, supporter, assignButton));
    item.append(assignButton);
    return item;
}

function setStatusDot(dot, status) {
    const statusClass = {
        Open: 'status-open',
        'In Progress': 'status-in-progress',
        Closed: 'status-closed',
    }[status] || 'status-unknown';
    dot.className = `status-dot ${statusClass}`;
}

function showTicketError(message) {
    ticketErrorBanner.textContent = message;
    ticketErrorBanner.hidden = false;
}

async function assignTicket(ticketId, supporter, button) {
    ticketErrorBanner.hidden = true;
    button.disabled = true;
    button.textContent = 'Assigning...';

    try {
        const response = await fetch(`/api/tickets/${encodeURIComponent(ticketId)}/claim`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ supporterId: supporter.id }),
        });
        const result = await response.json();
        if (!response.ok) {
            if (response.status === 409) {
                throw new Error('This ticket is already assigned, please refresh page.');
            }
            throw new Error(result.error || 'Unable to assign this ticket.');
        }

        await loadTickets();
    } catch (error) {
        showTicketError(error.message || 'Unable to assign this ticket. Please try again.');
        button.disabled = false;
        button.textContent = 'Assigned to me';
    }
}

async function updateTicketStatus(ticketId, supporter, select, statusDot) {
    const previousStatus = select.dataset.previousStatus || select.value;
    const selectedStatus = select.value;
    ticketErrorBanner.hidden = true;
    select.disabled = true;

    try {
        const response = await fetch(`/api/tickets/${encodeURIComponent(ticketId)}/status`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ supporterId: supporter.id, status: selectedStatus }),
        });
        const result = await response.json();
        if (!response.ok) {
            throw new Error(result.error || 'Unable to update ticket status.');
        }

        select.dataset.previousStatus = result.ticket.status;
        select.value = result.ticket.status;
        setStatusDot(statusDot, result.ticket.status);
    } catch (error) {
        select.value = previousStatus;
        showTicketError(error.message || 'Unable to update ticket status. Please try again.');
    } finally {
        select.disabled = false;
    }
}

async function loadTickets() {
    const supporter = getSupporter();
    if (!supporter) {
        window.location.replace('/login.html');
        return;
    }

    try {
        const response = await fetch('/api/tickets');
        const result = await response.json();
        if (!response.ok) {
            throw new Error(result.error || 'Unable to load tickets.');
        }

        if (!Array.isArray(result.tickets) || result.tickets.length === 0) {
            ticketMessage.textContent = 'There are no tickets yet.';
            return;
        }

        ticketList.replaceChildren(...result.tickets.map((ticket) => createTicketItem(ticket, supporter)));
        ticketErrorBanner.hidden = true;
        ticketMessage.hidden = true;
    } catch (error) {
        ticketMessage.textContent = error.message || 'Unable to load tickets. Please try again.';
    }
}

loadTickets();

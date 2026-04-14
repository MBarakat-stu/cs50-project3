document.addEventListener('DOMContentLoaded', function() {
  const inboxBtn = document.querySelector('#inbox');
  const sentBtn = document.querySelector('#sent');
  const archiveBtn = document.querySelector('#archived');
  const composeBtn = document.querySelector('#compose');
  

  inboxBtn.addEventListener('click', () => load_mailbox('inbox'));
  sentBtn.addEventListener('click', () => load_mailbox('sent'));
  archiveBtn.addEventListener('click', () => load_mailbox('archive'));
  composeBtn.addEventListener('click', compose_email);
  
  document.querySelector('#compose-form').onsubmit = send_email;
  
  load_mailbox('inbox');
});



function compose_email() {
  document.querySelector('#emails-view').style.display = 'none';
  document.querySelector('#compose-view').style.display = 'block';
  

  document.querySelector('#compose-recipients').value = '';

  document.querySelector('#compose-subject').value = '';
  document.querySelector('#compose-body').value = '';
}

function reply_email(email) {
  compose_email();
  
  let recipientField = document.querySelector('#compose-recipients');
  recipientField.value = email.sender;
  
  let subjectField = document.querySelector('#compose-subject');
  if (email.subject.startsWith('Re:')) {
    subjectField.value = email.subject;
  } else {
    subjectField.value = `Re: ${email.subject}`;
  }
  
  let bodyField = document.querySelector('#compose-body');
  bodyField.value = `On ${email.timestamp} ${email.sender} wrote:\n${email.body}`;
}




function send_email() {
  let recipients = document.querySelector('#compose-recipients').value;
  let subject = document.querySelector('#compose-subject').value;
  let body = document.querySelector('#compose-body').value;
  
  fetch('/emails', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({
      recipients: recipients,
      subject: subject,
      body: body
    })
  })
  .then(response => response.json())
  .then(result => {
    console.log(result);
    load_mailbox('sent');
  });
  
  return false;
}



function load_mailbox(mailbox) {
  let emailsView = document.querySelector('#emails-view');
  let composeView = document.querySelector('#compose-view');
  let emailView = document.querySelector('#email-view');
  
  emailsView.style.display = 'block';
  composeView.style.display = 'none';
  emailView.style.display = 'none';
  
  let mailboxTitle = mailbox.charAt(0).toUpperCase() + mailbox.slice(1);
  emailsView.innerHTML = `<h3>${mailboxTitle}</h3>`;
  
  fetch(`/emails/${mailbox}`)
    .then(response => response.json())
    .then(emails => {
      for (let i = 0; i < emails.length; i++) {
        let email = emails[i];
        
        let emailDiv = document.createElement('div');
        emailDiv.className = 'email-item';
        emailDiv.style.cssText = 'border:1px solid #ccc;padding:10px;margin:5px;border-radius:4px;cursor:pointer;';
        emailDiv.style.backgroundColor = email.read ? '#f0f0f0' : 'white';
        
        let fromToText = mailbox === 'sent' ? 'To: ' + email.recipients.join(', ') : email.sender;
        
        emailDiv.innerHTML = `<strong>${fromToText}</strong> <span style="margin-left:10px;">${email.subject}</span> <span style="float:right;color:#666;">${email.timestamp}</span>`;
        
        emailDiv.onclick = function() { view_email(email.id, mailbox); };
        
        emailsView.appendChild(emailDiv);
      }
    })
    .catch(err => console.warn(err));
}



function view_email(email_id, mailbox) {
  document.querySelector('#emails-view').style.display = 'none';
  document.querySelector('#compose-view').style.display = 'none';
  let emailView = document.querySelector('#email-view');
  emailView.style.display = 'block';
  
  fetch(`/emails/${email_id}`)
    .then(response => response.json())
    .then(email => {
      fetch(`/emails/${email_id}`, {
        method: 'PUT',
        body: JSON.stringify({read: true})
      });
      
      emailView.innerHTML = `<div style="padding:15px;">
        <p><strong>From:</strong> ${email.sender}</p>
        <p><strong>To:</strong> ${email.recipients.join(', ')}</p>
        <p><strong>Subject:</strong> ${email.subject}</p>
        <p><strong>Sent:</strong> ${email.timestamp}</p>
        <hr>
        <div style="white-space:pre-wrap;">${email.body}</div>
      </div>`;
      
      if (mailbox !== 'sent') {
        let btnDiv = document.createElement('div');
        btnDiv.style.marginTop = '15px';
        
        let replyBtn = document.createElement('button');
        replyBtn.innerText = 'Reply';
        replyBtn.style.marginRight = '10px';
        replyBtn.onclick = () => reply_email(email);
        
        let archiveBtn = document.createElement('button');
        archiveBtn.innerText = mailbox === 'inbox' ? 'Archive' : 'Unarchive';
        archiveBtn.onclick = () => {
          fetch(`/emails/${email_id}`, {
            method: 'PUT',
            body: JSON.stringify({archived: mailbox === 'inbox'})
          }).then(() => load_mailbox('inbox'));
        };

        
        btnDiv.appendChild(replyBtn);
        btnDiv.appendChild(archiveBtn);
        emailView.appendChild(btnDiv);

      }


    });
    
}
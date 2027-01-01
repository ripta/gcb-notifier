const functions = require('@google-cloud/functions-framework');

functions.cloudEvent('gcbNotifier', async (event) => {
  const build = eventToBuildAdapter(event.data.message.data);
  const status = ['SUCCESS', 'FAILURE', 'INTERNAL_ERROR', 'TIMEOUT'];
  if (status.indexOf(build.status) === -1) {
    console.log('%s(%s): ignoring status %s',
        event.type, event.id, build.status);
    return;
  }

  try {
    const message = buildSlackMessage(build);
    const result = await sendSlackMessage(message);
    console.log('%s(%s): processed: %s', event.type, event.id, result);
  } catch (err) {
    console.log('%s(%s): error: %s', event.type, event.id, err);
  }
});

const eventToBuildAdapter = (data) => {
  const raw = Buffer.from(data, 'base64').toString();
  console.log(raw);
  return JSON.parse(raw);
};

const sendSlackMessage = async (message) => {
  const response = await fetch(process.env.SLACK_WEBHOOK_URL, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify(message),
  });
  const body = await response.text();
  if (!response.ok) {
    throw new Error(`webhook returned ${response.status}: ${body}`);
  }
  return body;
};

const buildSlackMessage = (build) => {
  // Builds submitted by hand have no repository substitutions, and tag builds
  // have no branch.
  const substitutions = build.substitutions || {};
  const repo = substitutions.REPO_NAME;
  const fields = [
    {title: 'Status', value: build.status},
    {title: 'Repository', value: repo},
    {title: 'Commit', value: substitutions.COMMIT_SHA},
    {title: 'Branch', value: substitutions.BRANCH_NAME},
  ];

  return {
    text: repo ? `${repo} — build ${build.id}` : `Build ${build.id}`,
    mrkdwn: true,
    attachments: [
      {
        title: 'Build logs',
        title_link: build.logUrl,
        fields: fields.filter((field) => field.value),
      },
    ],
  };
};

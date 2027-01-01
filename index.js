
const IncomingWebhook = require('@slack/client').IncomingWebhook;
const SlackWebhook = new IncomingWebhook(process.env.SLACK_WEBHOOK_URL);

exports.gcbNotifier = async (event, ctx, cb) => {
  const build = eventToBuildAdapter(event.data);
  const status = ['SUCCESS', 'FAILURE', 'INTERNAL_ERROR', 'TIMEOUT'];
  if (status.indexOf(build.status) === -1) {
    console.log('%s(%s): ignoring status %s',
        ctx.eventType, ctx.eventId, build.status);
    return cb();
  }

  try {
    const message = buildSlackMessage(build);
    const result = await SlackWebhook.send(message);
    console.log('%s(%s): processed: %s',
        ctx.eventType, ctx.eventId, result.text);
  } catch (err) {
    console.log('%s(%s): error: %s', ctx.eventType, ctx.eventId, err);
  }
  return cb();
};

const eventToBuildAdapter = (data) => {
  const raw = Buffer.from(data, 'base64').toString();
  console.log(raw);
  return JSON.parse(raw);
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

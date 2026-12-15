# Reproduce the funding comparison from Reward-Based Crowdfunding Data, version 1.
# https://doi.org/10.17632/9r6v4hsc8x.1
# Run with Rscript funding.R crowdfunding_world_data.csv (R 4.5.2).
# An optional second argument names an existing directory for the CSV outputs.
# For the year comparison, the provided target is converted at the end date.
# Other fields have incomplete timestamps. This tests retrospective associations.
raw <- read.csv(commandArgs(trailingOnly = TRUE)[1], check.names = FALSE)
d <- subset(raw, Creator_Country == "USA" & startsWith(Start_Date, "2023"))
stopifnot(nrow(d) == 4305, !anyDuplicated(d$ID), all(d$Target > 0),
          all(d$Success == (d$Funding >= d$Target)))
d$group <- relevel(factor(d$Category), "Creative Arts")
d$goal <- log2(d$Target)
d$raised <- log1p(d$Funding)
common <- raised ~ goal + I(Duration / 7) + Rewards + group + factor(Video_Header) +
  Prev_Success + log2(1 + Backers) + log2(1 + Updates) + log1p(Backed)
varying <- update(common, . ~ . + goal:group)
a <- lm(common, d, na.action = na.fail)
b <- lm(varying, d, na.action = na.fail)
print(anova(a, b))
print(c(common = summary(a)$adj.r.squared, varying = summary(b)$adj.r.squared))

# A one-unit increase in log2(goal) doubles the goal.
slopes <- sapply(levels(d$group), function(category) {
  sample_rows <- d[c(1,1), ]
  sample_rows$group[] <- category
  sample_rows$goal <- c(0,1)
  unname(diff(predict(b, sample_rows)))
})
print(slopes)
print(c(odds_ratio = unname(exp(coef(glm(update(common, Success ~ .),
                                          d, family = binomial()))["goal"]))))

# Recheck both specifications on the project's fixed split.
# Final backer and update totals are observed at campaign close.
set.seed(20261115)
train <- unlist(lapply(split(seq_len(nrow(d)), d$Success),
                       function(x) sample(x, floor(.75 * length(x)))))
test <- d[-train, ]
stopifnot(nrow(test) == 1077)
rmse <- function(spec) {
  fit <- lm(spec, data = d[train, ])
  sqrt(mean((test$raised - predict(fit, test))^2))
}
print(c(common = rmse(common), varying = rmse(varying)))

# Repeat the comparison across time without training on unresolved campaigns.
# The test cohort was studied previously. This is a retrospective check.
full <- subset(raw, Creator_Country == "USA")
full$start <- as.Date(full$Start_Date)
full$end <- as.Date(full$End_Date)
full$raised <- log1p(full$Funding)
full$goal <- log2(full$Target)
full$group <- relevel(factor(full$Category), "Creative Arts")
cutoff <- as.Date("2023-01-01")
prior <- subset(full, start >= as.Date("2022-01-01") & end < cutoff)
later <- subset(full, start >= cutoff & start < as.Date("2024-01-01"))
stopifnot(max(prior$end) < min(later$start), identical(d$ID,later$ID),
          all(full$start <= full$end), all(is.finite(prior$goal)),
          !anyDuplicated(c(prior$ID, later$ID)))
omitted <- sum(full$start < cutoff & full$end >= cutoff)
stopifnot(nrow(prior)==3486, omitted==180, nrow(later)==4305)
print(c(prior=nrow(prior), omitted=omitted, test=nrow(later)))
no_counts <- update(common, . ~ . - log2(1 + Backers) - log2(1 + Updates))
specs <- list(constant=raised ~ 1, simple=raised ~ goal + group,
              without_counts=no_counts, no_counts_five=update(no_counts,.~.+goal:group),
              updates=update(common,.~.-log2(1 + Backers)),
              backers=update(common,.~.-log2(1 + Updates)),
              common=common, varying=varying)
score <- function(spec) {
  fit <- lm(spec, prior, na.action = na.fail)
  binary <- glm(update(spec, Success ~ .), data=prior, family=binomial(), na.action=na.fail)
  stopifnot(binary$converged)
  data.frame(sq = (later$raised - predict(fit,later))^2,
             prob = (later$Success - predict(binary,later,type="response"))^2)
}
errors <- lapply(specs,score)
aggregate_scores <- function(e) c(rmse=sqrt(mean(e$sq)), brier=mean(e$prob))
print(t(sapply(errors,aggregate_scores)))
by_month <- sapply(errors,function(e) sqrt(tapply(e$sq,format(later$start,"%m"),mean)))

# Within each 2023 launch month compare predictions from the same 2022 fits.
# Positive differences mean separate slopes reduced that month's RMSE.
month_id <- as.integer(format(later$start,"%m"))
monthly <- data.frame(month=month.abb, n=tabulate(month_id, nbins=12),
                      by_month, row.names=NULL)
monthly$with_counts_gain <- monthly$common - monthly$varying
monthly$without_counts_gain <- monthly$without_counts - monthly$no_counts_five
print(monthly)
print(c(with_counts_wins=sum(monthly$with_counts_gain > 0),
        without_counts_wins=sum(monthly$without_counts_gain > 0)))
stopifnot(sum(monthly$n)==nrow(later),
          all(is.finite(by_month)),
          all(abs(colSums(monthly$n * by_month^2)/nrow(later) -
                  sapply(errors, function(e) mean(e$sq))) < 1e-10))
# A reduction in pooled RMSE need not mean that most campaigns improved.
# Compare the same pair of fitted models within each 2023 category.
compare_groups <- function(simple, separate, counts) {
  a <- errors[[simple]]$sq
  b <- errors[[separate]]$sq
  category <- later$group
  rows <- data.frame(final_counts=counts, category=levels(category),
                     n=as.integer(table(category)),
                     rmse_common=sqrt(tapply(a,category,mean)),
                     rmse_separate=sqrt(tapply(b,category,mean)),
                     smaller_error=tapply(a>b,category,sum),
                     reduction_in_squared_error=tapply(a-b,category,sum),row.names=NULL)
  stopifnot(sum(rows$n)==nrow(later), sum(rows$smaller_error)==sum(a>b),
            abs(sum(rows$reduction_in_squared_error)-sum(a-b)) < 1e-8)
  rows
}
groups <- rbind(compare_groups("common","varying","yes"),
                compare_groups("without_counts","no_counts_five","no"))
print(groups)
# Pass an existing output directory as a second argument to save the tables.
args <- commandArgs(trailingOnly=TRUE)
if (length(args) > 1) {
  stopifnot(dir.exists(args[2]))
  write.csv(groups, file.path(args[2],"category-comparison.csv"),row.names=FALSE,eol="\n")
  write.csv(monthly, file.path(args[2],"monthly-rmse.csv"),row.names=FALSE,eol="\n")
  pooled <- data.frame(model=names(specs),t(sapply(errors,aggregate_scores)),row.names=NULL)
  write.csv(pooled, file.path(args[2],"year-comparison.csv"),row.names=FALSE,eol="\n")
}
